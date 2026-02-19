import { Injectable, Logger } from '@nestjs/common';
import traverse from '@babel/traverse';
import * as t from '@babel/types';
import * as parser from '@babel/parser';
import * as path from 'path';
import {
    RoutingAnalysis,
    RouteDefinition,
    RouterLibrary,
    FileAnalysisResult,
} from '../interfaces/analysis.interfaces';

/** NPM packages we recognise as routing libraries. */
const ROUTER_LIBRARY_MAP: Record<string, RouterLibrary> = {
    'react-router-dom': 'react-router-dom',
    'react-router': 'react-router-dom',
    '@tanstack/router': '@tanstack/router',
    '@tanstack/react-router': '@tanstack/router',
    'next/router': 'next/router',
    'next/navigation': 'next/router',
    wouter: 'wouter',
};

@Injectable()
export class RouteExtractorService {
    private readonly logger = new Logger(RouteExtractorService.name);

    /**
     * Given all per-file analyses and their source code, extract all route
     * definitions and determine the active routing library.
     *
     * @param fileAnalyses  Results from AstAnalyzerService for every file.
     * @param fileSources   Map of filePath → raw source, for deep JSX traversal.
     */
    extract(
        fileAnalyses: FileAnalysisResult[],
        fileSources: Map<string, string>,
    ): RoutingAnalysis {
        // ── 1. Detect router library ──────────────────────────────────────────
        const library = this.detectLibrary(fileAnalyses);

        if (library === 'none') {
            this.logger.log('No routing library detected.');
            return { library, routes: [], configFiles: [] };
        }

        this.logger.log(`Detected routing library: ${library}`);

        // ── 2. Find files that import from the router ─────────────────────────
        const routerFiles = fileAnalyses.filter((fa) =>
            fa.imports.some((imp) => ROUTER_LIBRARY_MAP[imp.source] === library),
        );

        const configFiles = routerFiles.map((f) => f.path);
        const routes: RouteDefinition[] = [];

        for (const fa of routerFiles) {
            const source = fileSources.get(fa.path);
            if (!source) continue;

            try {
                const fileRoutes = this.extractRoutesFromFile(
                    fa.path,
                    source,
                    library,
                );
                routes.push(...fileRoutes);
            } catch (err) {
                this.logger.warn(
                    `Failed to extract routes from ${fa.path}: ${err.message}`,
                );
            }
        }

        return { library, routes, configFiles };
    }

    // ── Private helpers ────────────────────────────────────────────────────────

    private detectLibrary(fileAnalyses: FileAnalysisResult[]): RouterLibrary {
        for (const fa of fileAnalyses) {
            for (const imp of fa.imports) {
                const mapped = ROUTER_LIBRARY_MAP[imp.source];
                if (mapped) return mapped;
            }
        }
        return 'none';
    }

    /**
     * Parse a single file and pull <Route>, <Routes>, createBrowserRouter, etc.
     */
    private extractRoutesFromFile(
        filePath: string,
        source: string,
        library: RouterLibrary,
    ): RouteDefinition[] {
        const ast = parser.parse(source, {
            sourceType: 'module',
            plugins: ['jsx', 'typescript', 'classProperties', 'dynamicImport'],
            errorRecovery: true,
        });

        const routes: RouteDefinition[] = [];

        traverse(ast, {
            // ── <Route path="/foo" element={<Foo/>} /> ─────────────────────────
            JSXOpeningElement: ({ node }) => {
                const elementName = t.isJSXIdentifier(node.name)
                    ? node.name.name
                    : null;
                if (elementName !== 'Route') return;

                const routeDef = this.extractJSXRoute(node);
                if (routeDef) routes.push(routeDef);
            },

            // ── createBrowserRouter([{ path: '/', Component: Home }]) ──────────
            CallExpression: (nodePath) => {
                const calleeName = t.isIdentifier(nodePath.node.callee)
                    ? nodePath.node.callee.name
                    : t.isMemberExpression(nodePath.node.callee) &&
                        t.isIdentifier(nodePath.node.callee.property)
                        ? nodePath.node.callee.property.name
                        : null;

                if (
                    calleeName &&
                    [
                        'createBrowserRouter',
                        'createHashRouter',
                        'createMemoryRouter',
                        'createRouter',
                    ].includes(calleeName)
                ) {
                    const arg = nodePath.node.arguments[0];
                    if (t.isArrayExpression(arg)) {
                        for (const el of arg.elements) {
                            if (t.isObjectExpression(el)) {
                                const routeDef = this.extractObjectRoute(el, filePath);
                                if (routeDef) routes.push(routeDef);
                            }
                        }
                    }
                }
            },
        });

        return routes;
    }

    /** Extract path + element from a JSX <Route> element. */
    private extractJSXRoute(
        node: t.JSXOpeningElement,
    ): RouteDefinition | null {
        let routePath: string | null = null;
        let componentName: string | null = null;

        for (const attr of node.attributes) {
            if (!t.isJSXAttribute(attr)) continue;
            const attrName = t.isJSXIdentifier(attr.name) ? attr.name.name : null;
            if (!attrName) continue;

            if (attrName === 'path') {
                if (t.isStringLiteral(attr.value)) {
                    routePath = attr.value.value;
                } else if (
                    t.isJSXExpressionContainer(attr.value) &&
                    t.isStringLiteral(attr.value.expression)
                ) {
                    routePath = attr.value.expression.value;
                }
            }

            if (attrName === 'element' || attrName === 'component' || attrName === 'Component') {
                if (t.isJSXExpressionContainer(attr.value)) {
                    const expr = attr.value.expression;

                    // element={<Foo />}
                    if (
                        t.isJSXElement(expr) &&
                        t.isJSXIdentifier(expr.openingElement.name)
                    ) {
                        componentName = expr.openingElement.name.name;
                    }
                    // component={Foo} or Component={Foo}
                    if (t.isIdentifier(expr)) {
                        componentName = expr.name;
                    }
                }
            }
        }

        if (!routePath) return null;

        return {
            path: routePath,
            component: componentName ?? 'Unknown',
            componentFile: null, // resolved later by ComponentGraphService
            isLayout: false,
            children: [],
        };
    }

    /** Extract route config from a JS object literal (createBrowserRouter style). */
    private extractObjectRoute(
        node: t.ObjectExpression,
        _fromFile: string,
    ): RouteDefinition | null {
        let routePath: string | null = null;
        let componentName: string | null = null;
        const children: RouteDefinition[] = [];

        for (const prop of node.properties) {
            if (!t.isObjectProperty(prop) || !t.isIdentifier(prop.key)) continue;
            const key = prop.key.name;

            if (key === 'path' && t.isStringLiteral(prop.value)) {
                routePath = prop.value.value;
            }

            if (
                (key === 'element' || key === 'Component' || key === 'component') &&
                t.isIdentifier(prop.value)
            ) {
                componentName = prop.value.name;
            }

            if (key === 'children' && t.isArrayExpression(prop.value)) {
                for (const el of prop.value.elements) {
                    if (t.isObjectExpression(el)) {
                        const child = this.extractObjectRoute(el, _fromFile);
                        if (child) children.push(child);
                    }
                }
            }
        }

        if (!routePath) return null;

        return {
            path: routePath,
            component: componentName ?? 'Unknown',
            componentFile: null,
            isLayout: children.length > 0,
            children,
        };
    }
}
