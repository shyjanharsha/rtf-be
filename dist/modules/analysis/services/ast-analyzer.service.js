"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var AstAnalyzerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AstAnalyzerService = void 0;
const common_1 = require("@nestjs/common");
const parser = require("@babel/parser");
const traverse_1 = require("@babel/traverse");
const t = require("@babel/types");
const path = require("path");
let AstAnalyzerService = AstAnalyzerService_1 = class AstAnalyzerService {
    constructor() {
        this.logger = new common_1.Logger(AstAnalyzerService_1.name);
    }
    analyzeFile(filePath, content) {
        this.logger.debug(`Analyzing: ${filePath}`);
        const isTypeScript = filePath.endsWith('.ts') || filePath.endsWith('.tsx');
        const hasJSXExtension = filePath.endsWith('.tsx') || filePath.endsWith('.jsx');
        let ast;
        try {
            ast = parser.parse(content, {
                sourceType: 'module',
                plugins: [
                    'jsx',
                    ...(isTypeScript
                        ? ['typescript']
                        : ['flow']),
                    'classProperties',
                    'dynamicImport',
                    'optionalChaining',
                    'nullishCoalescingOperator',
                    'decorators-legacy',
                ],
                errorRecovery: true,
            });
        }
        catch (err) {
            this.logger.warn(`Babel parse error in ${filePath}: ${err.message}. Returning partial result.`);
            return this.emptyResult(filePath, isTypeScript);
        }
        const imports = [];
        const exports = [];
        const components = [];
        let hasJSX = hasJSXExtension;
        const componentNames = new Set();
        (0, traverse_1.default)(ast, {
            ImportDeclaration: ({ node }) => {
                const record = this.extractImport(node, filePath);
                imports.push(record);
            },
            ExportDefaultDeclaration: ({ node }) => {
                let name = '__default__';
                if (t.isFunctionDeclaration(node.declaration) &&
                    node.declaration.id) {
                    name = node.declaration.id.name;
                }
                else if (t.isIdentifier(node.declaration)) {
                    name = node.declaration.name;
                }
                exports.push({ name, kind: 'default' });
            },
            ExportNamedDeclaration: ({ node }) => {
                if (node.declaration) {
                    if (t.isFunctionDeclaration(node.declaration) &&
                        node.declaration.id) {
                        exports.push({
                            name: node.declaration.id.name,
                            kind: 'named',
                        });
                    }
                    else if (t.isVariableDeclaration(node.declaration)) {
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
            JSXElement: () => {
                hasJSX = true;
            },
            FunctionDeclaration: (nodePath) => {
                const component = this.extractFunctionComponent(nodePath, 'function', content);
                if (component) {
                    components.push(component);
                    componentNames.add(component.name);
                }
            },
            VariableDeclaration: (nodePath) => {
                for (const decl of nodePath.node.declarations) {
                    if (!t.isIdentifier(decl.id))
                        continue;
                    const name = decl.id.name;
                    if (!/^[A-Z]/.test(name))
                        continue;
                    const init = decl.init;
                    if (!init)
                        continue;
                    if (t.isArrowFunctionExpression(init) ||
                        t.isFunctionExpression(init)) {
                        const component = this.extractArrowComponent(name, init, content);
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
    extractImport(node, fromFile) {
        const source = node.source.value;
        const specifiers = [];
        let defaultSpecifier = null;
        let namespaceSpecifier = null;
        for (const spec of node.specifiers) {
            if (t.isImportDefaultSpecifier(spec)) {
                defaultSpecifier = spec.local.name;
            }
            else if (t.isImportNamespaceSpecifier(spec)) {
                namespaceSpecifier = spec.local.name;
            }
            else if (t.isImportSpecifier(spec)) {
                const importedName = t.isIdentifier(spec.imported)
                    ? spec.imported.name
                    : spec.imported.value;
                specifiers.push(importedName);
            }
        }
        const isLocal = source.startsWith('./') ||
            source.startsWith('../') ||
            source.startsWith('/') ||
            source.startsWith('@/') ||
            source.startsWith('~/');
        return { source, specifiers, defaultSpecifier, namespaceSpecifier, isLocal };
    }
    extractFunctionComponent(nodePath, declarationType, content) {
        const node = nodePath.node;
        if (!node.id || !/^[A-Z]/.test(node.id.name))
            return null;
        const hooksUsed = this.collectHooks(nodePath, content);
        const props = this.extractPropsParam(node.params);
        const returnsJSX = this.bodyContainsJSX(node.body);
        if (!returnsJSX && hooksUsed.length === 0)
            return null;
        return {
            name: node.id.name,
            declarationType,
            hasHooks: hooksUsed.length > 0,
            hasLocalState: hooksUsed.includes('useState') || hooksUsed.includes('useReducer'),
            usesContext: hooksUsed.includes('useContext'),
            hooksUsed,
            returnsJSX,
            props,
        };
    }
    extractArrowComponent(name, init, content) {
        const hooksUsed = this.collectHooksFromNode(init.body, content);
        const returnsJSX = t.isBlockStatement(init.body)
            ? this.bodyContainsJSX(init.body)
            : t.isJSXElement(init.body) || t.isJSXFragment(init.body);
        if (!returnsJSX && hooksUsed.length === 0)
            return null;
        const props = this.extractPropsParam(init.params);
        return {
            name,
            declarationType: 'arrowFunction',
            hasHooks: hooksUsed.length > 0,
            hasLocalState: hooksUsed.includes('useState') || hooksUsed.includes('useReducer'),
            usesContext: hooksUsed.includes('useContext'),
            hooksUsed,
            returnsJSX,
            props,
        };
    }
    extractClassComponent(nodePath) {
        const node = nodePath.node;
        if (!node.id || !/^[A-Z]/.test(node.id.name))
            return null;
        const superClass = node.superClass;
        if (!superClass)
            return null;
        const isReactClass = (t.isIdentifier(superClass) && superClass.name === 'Component') ||
            (t.isMemberExpression(superClass) &&
                t.isIdentifier(superClass.property) &&
                superClass.property.name === 'Component');
        if (!isReactClass)
            return null;
        return {
            name: node.id.name,
            declarationType: 'classComponent',
            hasHooks: false,
            hasLocalState: true,
            usesContext: false,
            hooksUsed: [],
            returnsJSX: true,
            props: [],
        };
    }
    collectHooks(nodePath, _content) {
        const hooks = new Set();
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
    collectHooksFromNode(body, _content) {
        const hooks = new Set();
        const visit = (node) => {
            if (t.isCallExpression(node)) {
                const name = this.getCallName(node);
                if (name && /^use[A-Z]/.test(name))
                    hooks.add(name);
            }
            for (const key of Object.keys(node)) {
                const child = node[key];
                if (child && typeof child === 'object') {
                    if (Array.isArray(child)) {
                        child.forEach((c) => {
                            if (c && typeof c.type === 'string')
                                visit(c);
                        });
                    }
                    else if (typeof child.type === 'string') {
                        visit(child);
                    }
                }
            }
        };
        visit(body);
        return [...hooks];
    }
    getCallName(node) {
        if (t.isIdentifier(node.callee))
            return node.callee.name;
        if (t.isMemberExpression(node.callee) &&
            t.isIdentifier(node.callee.property)) {
            return node.callee.property.name;
        }
        return null;
    }
    bodyContainsJSX(body) {
        const src = JSON.stringify(body);
        return src.includes('"JSXElement"') || src.includes('"JSXFragment"');
    }
    extractPropsParam(params) {
        if (!params || params.length === 0)
            return [];
        const first = params[0];
        if (t.isIdentifier(first))
            return [first.name];
        if (t.isObjectPattern(first)) {
            return first.properties
                .filter((p) => t.isObjectProperty(p))
                .map((p) => (t.isIdentifier(p.key) ? p.key.name : '?'));
        }
        if (t.isAssignmentPattern(first) && t.isObjectPattern(first.left)) {
            return first.left.properties
                .filter((p) => t.isObjectProperty(p))
                .map((p) => (t.isIdentifier(p.key) ? p.key.name : '?'));
        }
        return [];
    }
    resolveLocalPath(fromFile, importSource) {
        const fromDir = path.dirname(fromFile);
        const resolved = path.normalize(path.join(fromDir, importSource));
        return resolved.replace(/\\/g, '/');
    }
    emptyResult(filePath, isTypeScript) {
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
};
exports.AstAnalyzerService = AstAnalyzerService;
exports.AstAnalyzerService = AstAnalyzerService = AstAnalyzerService_1 = __decorate([
    (0, common_1.Injectable)()
], AstAnalyzerService);
//# sourceMappingURL=ast-analyzer.service.js.map