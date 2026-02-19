import { Injectable, Logger } from '@nestjs/common';
import * as parser from '@babel/parser';
import traverse, { NodePath } from '@babel/traverse';
import * as t from '@babel/types';
import * as path from 'path';
import {
    FileAnalysisResult,
    ImportRecord,
    ExportRecord,
    ComponentRecord,
} from '../interfaces/analysis.interfaces';

@Injectable()
export class AstAnalyzerService {
    private readonly logger = new Logger(AstAnalyzerService.name);

    /**
     * Parse a single source file and return its full AST-level analysis.
     */
    analyzeFile(filePath: string, content: string): FileAnalysisResult {
        this.logger.debug(`Analyzing: ${filePath}`);

        const isTypeScript =
            filePath.endsWith('.ts') || filePath.endsWith('.tsx');
        const hasJSXExtension =
            filePath.endsWith('.tsx') || filePath.endsWith('.jsx');

        let ast: t.File;
        try {
            ast = parser.parse(content, {
                sourceType: 'module',
                plugins: [
                    'jsx',
                    ...(isTypeScript
                        ? (['typescript'] as parser.ParserPlugin[])
                        : (['flow'] as parser.ParserPlugin[])),
                    'classProperties',
                    'dynamicImport',
                    'optionalChaining',
                    'nullishCoalescingOperator',
                    'decorators-legacy',
                ],
                errorRecovery: true,
            });
        } catch (err) {
            this.logger.warn(
                `Babel parse error in ${filePath}: ${err.message}. Returning partial result.`,
            );
            return this.emptyResult(filePath, isTypeScript);
        }

        const imports: ImportRecord[] = [];
        const exports: ExportRecord[] = [];
        const components: ComponentRecord[] = [];
        let hasJSX = hasJSXExtension;

        // ── Collect detected component names first (for graph later) ──
        const componentNames = new Set<string>();

        traverse(ast, {
            // ── IMPORTS ─────────────────────────────────────────────────────────
            ImportDeclaration: ({ node }) => {
                const record = this.extractImport(node, filePath);
                imports.push(record);
            },

            // ── EXPORTS ─────────────────────────────────────────────────────────
            ExportDefaultDeclaration: ({ node }) => {
                let name = '__default__';
                if (
                    t.isFunctionDeclaration(node.declaration) &&
                    node.declaration.id
                ) {
                    name = node.declaration.id.name;
                } else if (
                    t.isIdentifier(node.declaration)
                ) {
                    name = node.declaration.name;
                }
                exports.push({ name, kind: 'default' });
            },
            ExportNamedDeclaration: ({ node }) => {
                if (node.declaration) {
                    if (
                        t.isFunctionDeclaration(node.declaration) &&
                        node.declaration.id
                    ) {
                        exports.push({
                            name: node.declaration.id.name,
                            kind: 'named',
                        });
                    } else if (
                        t.isVariableDeclaration(node.declaration)
                    ) {
                        for (const decl of node.declaration.declarations) {
                            if (t.isIdentifier(decl.id)) {
                                exports.push({ name: decl.id.name, kind: 'named' });
                            }
                        }
                    }
                }
                for (const spec of node.specifiers) {
                    if (t.isExportSpecifier(spec)) {
                        const exportedName = t.isIdentifier(spec.exported)
                            ? spec.exported.name
                            : spec.exported.value;
                        exports.push({ name: exportedName, kind: 'named' });
                    }
                }
            },

            // ── JSX DETECTION ───────────────────────────────────────────────────
            JSXElement: () => {
                hasJSX = true;
            },

            // ── FUNCTION COMPONENTS ─────────────────────────────────────────────
            FunctionDeclaration: (nodePath) => {
                const component = this.extractFunctionComponent(
                    nodePath,
                    'function',
                    content,
                );
                if (component) {
                    components.push(component);
                    componentNames.add(component.name);
                }
            },

            // ── ARROW FUNCTION COMPONENTS & CLASS COMPONENTS ─────────────────────
            VariableDeclaration: (nodePath) => {
                for (const decl of nodePath.node.declarations) {
                    if (!t.isIdentifier(decl.id)) continue;
                    const name = decl.id.name;
                    if (!/^[A-Z]/.test(name)) continue; // must be PascalCase

                    const init = decl.init;
                    if (!init) continue;

                    if (
                        t.isArrowFunctionExpression(init) ||
                        t.isFunctionExpression(init)
                    ) {
                        const component = this.extractArrowComponent(
                            name,
                            init,
                            content,
                        );
                        if (component) {
                            components.push(component);
                            componentNames.add(component.name);
                        }
                    }
                }
            },

            ClassDeclaration: (nodePath) => {
                const component = this.extractClassComponent(nodePath);
                if (component) {
                    components.push(component);
                    componentNames.add(component.name);
                }
            },
        });

        // Resolve local dependency paths
        const localDependencies = imports
            .filter((imp) => imp.isLocal)
            .map((imp) => this.resolveLocalPath(filePath, imp.source));

        return {
            path: filePath,
            imports,
            exports,
            components,
            localDependencies,
            hasJSX,
            isTypeScript,
        };
    }

    // ── Private helpers ────────────────────────────────────────────────────────

    private extractImport(
        node: t.ImportDeclaration,
        fromFile: string,
    ): ImportRecord {
        const source = node.source.value;
        const specifiers: string[] = [];
        let defaultSpecifier: string | null = null;
        let namespaceSpecifier: string | null = null;

        for (const spec of node.specifiers) {
            if (t.isImportDefaultSpecifier(spec)) {
                defaultSpecifier = spec.local.name;
            } else if (t.isImportNamespaceSpecifier(spec)) {
                namespaceSpecifier = spec.local.name;
            } else if (t.isImportSpecifier(spec)) {
                // imported name (could be renamed locally, we track the original export name)
                const importedName = t.isIdentifier(spec.imported)
                    ? spec.imported.name
                    : spec.imported.value;
                specifiers.push(importedName);
            }
        }

        const isLocal =
            source.startsWith('./') ||
            source.startsWith('../') ||
            source.startsWith('/') ||
            source.startsWith('@/') || // common tsconfig path alias
            source.startsWith('~/');

        return { source, specifiers, defaultSpecifier, namespaceSpecifier, isLocal };
    }

    private extractFunctionComponent(
        nodePath: NodePath<t.FunctionDeclaration>,
        declarationType: ComponentRecord['declarationType'],
        content: string,
    ): ComponentRecord | null {
        const node = nodePath.node;
        if (!node.id || !/^[A-Z]/.test(node.id.name)) return null;

        const hooksUsed = this.collectHooks(nodePath, content);
        const props = this.extractPropsParam(node.params);
        const returnsJSX = this.bodyContainsJSX(node.body);

        if (!returnsJSX && hooksUsed.length === 0) return null; // not a component

        return {
            name: node.id.name,
            declarationType,
            hasHooks: hooksUsed.length > 0,
            hasLocalState:
                hooksUsed.includes('useState') || hooksUsed.includes('useReducer'),
            usesContext: hooksUsed.includes('useContext'),
            hooksUsed,
            returnsJSX,
            props,
        };
    }

    private extractArrowComponent(
        name: string,
        init: t.ArrowFunctionExpression | t.FunctionExpression,
        content: string,
    ): ComponentRecord | null {
        const hooksUsed = this.collectHooksFromNode(init.body, content);
        const returnsJSX = t.isBlockStatement(init.body)
            ? this.bodyContainsJSX(init.body)
            : t.isJSXElement(init.body) || t.isJSXFragment(init.body);

        if (!returnsJSX && hooksUsed.length === 0) return null;

        const props = this.extractPropsParam(init.params);

        return {
            name,
            declarationType: 'arrowFunction',
            hasHooks: hooksUsed.length > 0,
            hasLocalState:
                hooksUsed.includes('useState') || hooksUsed.includes('useReducer'),
            usesContext: hooksUsed.includes('useContext'),
            hooksUsed,
            returnsJSX,
            props,
        };
    }

    private extractClassComponent(
        nodePath: NodePath<t.ClassDeclaration>,
    ): ComponentRecord | null {
        const node = nodePath.node;
        if (!node.id || !/^[A-Z]/.test(node.id.name)) return null;

        // Must extend React.Component or Component
        const superClass = node.superClass;
        if (!superClass) return null;
        const isReactClass =
            (t.isIdentifier(superClass) && superClass.name === 'Component') ||
            (t.isMemberExpression(superClass) &&
                t.isIdentifier(superClass.property) &&
                superClass.property.name === 'Component');
        if (!isReactClass) return null;

        return {
            name: node.id.name,
            declarationType: 'classComponent',
            hasHooks: false, // class components can't use hooks
            hasLocalState: true, // class components always have this.state
            usesContext: false,
            hooksUsed: [],
            returnsJSX: true,
            props: [],
        };
    }

    /**
     * Traverse a NodePath and collect all Hook call names.
     */
    private collectHooks(
        nodePath: NodePath<t.FunctionDeclaration>,
        _content: string,
    ): string[] {
        const hooks = new Set<string>();
        nodePath.traverse({
            CallExpression: ({ node }) => {
                const name = this.getCallName(node);
                if (name && /^use[A-Z]/.test(name)) {
                    hooks.add(name);
                }
            },
        });
        return [...hooks];
    }

    private collectHooksFromNode(
        body: t.BlockStatement | t.Expression,
        _content: string,
    ): string[] {
        const hooks = new Set<string>();

        const visit = (node: t.Node) => {
            if (t.isCallExpression(node)) {
                const name = this.getCallName(node);
                if (name && /^use[A-Z]/.test(name)) hooks.add(name);
            }
            for (const key of Object.keys(node)) {
                const child = (node as any)[key];
                if (child && typeof child === 'object') {
                    if (Array.isArray(child)) {
                        child.forEach((c) => {
                            if (c && typeof c.type === 'string') visit(c);
                        });
                    } else if (typeof child.type === 'string') {
                        visit(child);
                    }
                }
            }
        };

        visit(body);
        return [...hooks];
    }

    private getCallName(node: t.CallExpression): string | null {
        if (t.isIdentifier(node.callee)) return node.callee.name;
        if (
            t.isMemberExpression(node.callee) &&
            t.isIdentifier(node.callee.property)
        ) {
            return node.callee.property.name;
        }
        return null;
    }

    private bodyContainsJSX(body: t.BlockStatement): boolean {
        const src = JSON.stringify(body);
        return src.includes('"JSXElement"') || src.includes('"JSXFragment"');
    }

    private extractPropsParam(params: (t.Pattern | t.RestElement | t.Identifier | t.TSParameterProperty)[]): string[] {
        if (!params || params.length === 0) return [];
        const first = params[0];

        if (t.isIdentifier(first)) return [first.name];
        if (t.isObjectPattern(first)) {
            return first.properties
                .filter((p): p is t.ObjectProperty => t.isObjectProperty(p))
                .map((p) => (t.isIdentifier(p.key) ? p.key.name : '?'));
        }
        if (t.isAssignmentPattern(first) && t.isObjectPattern(first.left)) {
            return first.left.properties
                .filter((p): p is t.ObjectProperty => t.isObjectProperty(p))
                .map((p) => (t.isIdentifier(p.key) ? p.key.name : '?'));
        }
        return [];
    }

    /** Turn a relative import source into a normalised project-relative path. */
    resolveLocalPath(fromFile: string, importSource: string): string {
        const fromDir = path.dirname(fromFile);
        const resolved = path.normalize(path.join(fromDir, importSource));
        // Normalize to forward slashes for cross-platform consistency
        return resolved.replace(/\\/g, '/');
    }

    private emptyResult(
        filePath: string,
        isTypeScript: boolean,
    ): FileAnalysisResult {
        return {
            path: filePath,
            imports: [],
            exports: [],
            components: [],
            localDependencies: [],
            hasJSX: false,
            isTypeScript,
        };
    }
}
