"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var RouteExtractorService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RouteExtractorService = void 0;
const common_1 = require("@nestjs/common");
const traverse_1 = require("@babel/traverse");
const t = require("@babel/types");
const parser = require("@babel/parser");
const ROUTER_LIBRARY_MAP = {
    'react-router-dom': 'react-router-dom',
    'react-router': 'react-router-dom',
    '@tanstack/router': '@tanstack/router',
    '@tanstack/react-router': '@tanstack/router',
    'next/router': 'next/router',
    'next/navigation': 'next/router',
    wouter: 'wouter',
};
let RouteExtractorService = RouteExtractorService_1 = class RouteExtractorService {
    constructor() {
        this.logger = new common_1.Logger(RouteExtractorService_1.name);
    }
    extract(fileAnalyses, fileSources) {
        const library = this.detectLibrary(fileAnalyses);
        if (library === 'none') {
            this.logger.log('No routing library detected.');
            return { library, routes: [], configFiles: [] };
        }
        this.logger.log(`Detected routing library: ${library}`);
        const routerFiles = fileAnalyses.filter((fa) => fa.imports.some((imp) => ROUTER_LIBRARY_MAP[imp.source] === library));
        const configFiles = routerFiles.map((f) => f.path);
        const routes = [];
        for (const fa of routerFiles) {
            const source = fileSources.get(fa.path);
            if (!source)
                continue;
            try {
                const fileRoutes = this.extractRoutesFromFile(fa.path, source, library);
                routes.push(...fileRoutes);
            }
            catch (err) {
                this.logger.warn(`Failed to extract routes from ${fa.path}: ${err.message}`);
            }
        }
        return { library, routes, configFiles };
    }
    detectLibrary(fileAnalyses) {
        for (const fa of fileAnalyses) {
            for (const imp of fa.imports) {
                const mapped = ROUTER_LIBRARY_MAP[imp.source];
                if (mapped)
                    return mapped;
            }
        }
        return 'none';
    }
    extractRoutesFromFile(filePath, source, library) {
        const ast = parser.parse(source, {
            sourceType: 'module',
            plugins: ['jsx', 'typescript', 'classProperties', 'dynamicImport'],
            errorRecovery: true,
        });
        const routes = [];
        (0, traverse_1.default)(ast, {
            JSXOpeningElement: ({ node }) => {
                const elementName = t.isJSXIdentifier(node.name)
                    ? node.name.name
                    : null;
                if (elementName !== 'Route')
                    return;
                const routeDef = this.extractJSXRoute(node);
                if (routeDef)
                    routes.push(routeDef);
            },
            CallExpression: (nodePath) => {
                const calleeName = t.isIdentifier(nodePath.node.callee)
                    ? nodePath.node.callee.name
                    : t.isMemberExpression(nodePath.node.callee) &&
                        t.isIdentifier(nodePath.node.callee.property)
                        ? nodePath.node.callee.property.name
                        : null;
                if (calleeName &&
                    [
                        'createBrowserRouter',
                        'createHashRouter',
                        'createMemoryRouter',
                        'createRouter',
                    ].includes(calleeName)) {
                    const arg = nodePath.node.arguments[0];
                    if (t.isArrayExpression(arg)) {
                        for (const el of arg.elements) {
                            if (t.isObjectExpression(el)) {
                                const routeDef = this.extractObjectRoute(el, filePath);
                                if (routeDef)
                                    routes.push(routeDef);
                            }
                        }
                    }
                }
            },
        });
        return routes;
    }
    extractJSXRoute(node) {
        let routePath = null;
        let componentName = null;
        for (const attr of node.attributes) {
            if (!t.isJSXAttribute(attr))
                continue;
            const attrName = t.isJSXIdentifier(attr.name) ? attr.name.name : null;
            if (!attrName)
                continue;
            if (attrName === 'path') {
                if (t.isStringLiteral(attr.value)) {
                    routePath = attr.value.value;
                }
                else if (t.isJSXExpressionContainer(attr.value) &&
                    t.isStringLiteral(attr.value.expression)) {
                    routePath = attr.value.expression.value;
                }
            }
            if (attrName === 'element' || attrName === 'component' || attrName === 'Component') {
                if (t.isJSXExpressionContainer(attr.value)) {
                    const expr = attr.value.expression;
                    if (t.isJSXElement(expr) &&
                        t.isJSXIdentifier(expr.openingElement.name)) {
                        componentName = expr.openingElement.name.name;
                    }
                    if (t.isIdentifier(expr)) {
                        componentName = expr.name;
                    }
                }
            }
        }
        if (!routePath)
            return null;
        return {
            path: routePath,
            component: componentName ?? 'Unknown',
            componentFile: null,
            isLayout: false,
            children: [],
        };
    }
    extractObjectRoute(node, _fromFile) {
        let routePath = null;
        let componentName = null;
        const children = [];
        for (const prop of node.properties) {
            if (!t.isObjectProperty(prop) || !t.isIdentifier(prop.key))
                continue;
            const key = prop.key.name;
            if (key === 'path' && t.isStringLiteral(prop.value)) {
                routePath = prop.value.value;
            }
            if ((key === 'element' || key === 'Component' || key === 'component') &&
                t.isIdentifier(prop.value)) {
                componentName = prop.value.name;
            }
            if (key === 'children' && t.isArrayExpression(prop.value)) {
                for (const el of prop.value.elements) {
                    if (t.isObjectExpression(el)) {
                        const child = this.extractObjectRoute(el, _fromFile);
                        if (child)
                            children.push(child);
                    }
                }
            }
        }
        if (!routePath)
            return null;
        return {
            path: routePath,
            component: componentName ?? 'Unknown',
            componentFile: null,
            isLayout: children.length > 0,
            children,
        };
    }
};
exports.RouteExtractorService = RouteExtractorService;
exports.RouteExtractorService = RouteExtractorService = RouteExtractorService_1 = __decorate([
    (0, common_1.Injectable)()
], RouteExtractorService);
//# sourceMappingURL=route-extractor.service.js.map