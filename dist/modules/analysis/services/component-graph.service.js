"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var ComponentGraphService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ComponentGraphService = void 0;
const common_1 = require("@nestjs/common");
let ComponentGraphService = ComponentGraphService_1 = class ComponentGraphService {
    constructor() {
        this.logger = new common_1.Logger(ComponentGraphService_1.name);
    }
    build(fileAnalyses, routing, rootFilePath) {
        const fileToComponents = new Map();
        for (const fa of fileAnalyses) {
            const names = fa.components.map((c) => c.name);
            if (names.length > 0) {
                fileToComponents.set(this.normalizePath(fa.path), names);
            }
        }
        const nodes = {};
        for (const fa of fileAnalyses) {
            for (const comp of fa.components) {
                if (!nodes[comp.name]) {
                    nodes[comp.name] = {
                        name: comp.name,
                        file: fa.path,
                        children: [],
                        parents: [],
                        depth: -1,
                    };
                }
            }
        }
        for (const fa of fileAnalyses) {
            if (fa.components.length === 0)
                continue;
            const parentNames = fa.components.map((c) => c.name);
            for (const depPath of fa.localDependencies) {
                const normalized = this.normalizePath(depPath);
                const childNames = this.resolveComponentsFromPath(normalized, fileToComponents);
                for (const parentName of parentNames) {
                    for (const childName of childNames) {
                        if (parentName === childName)
                            continue;
                        const parentNode = nodes[parentName];
                        if (parentNode && !parentNode.children.includes(childName)) {
                            parentNode.children.push(childName);
                        }
                        const childNode = nodes[childName];
                        if (childNode && !childNode.parents.includes(parentName)) {
                            childNode.parents.push(parentName);
                        }
                    }
                }
            }
        }
        const rootComponent = this.detectRootComponent(nodes, fileAnalyses, rootFilePath);
        if (rootComponent && nodes[rootComponent]) {
            this.computeDepths(nodes, rootComponent);
        }
        for (const node of Object.values(nodes)) {
            if (node.depth === -1 && node.parents.length === 0) {
                node.depth = 0;
            }
        }
        this.logger.log(`Component graph built: ${Object.keys(nodes).length} components, root=${rootComponent ?? 'unknown'}`);
        return {
            nodes,
            rootComponent,
            totalComponents: Object.keys(nodes).length,
        };
    }
    detectRootComponent(nodes, fileAnalyses, rootFilePath) {
        const rootFile = fileAnalyses.find((fa) => this.normalizePath(fa.path) === this.normalizePath(rootFilePath));
        if (rootFile) {
            const defaultExport = rootFile.exports.find((e) => e.kind === 'default');
            if (defaultExport && nodes[defaultExport.name]) {
                return defaultExport.name;
            }
            if (rootFile.components.length > 0) {
                return rootFile.components[0].name;
            }
        }
        if (nodes['App'])
            return 'App';
        const orphan = Object.values(nodes).find((n) => n.parents.length === 0);
        return orphan?.name ?? null;
    }
    computeDepths(nodes, rootName) {
        const queue = [
            { name: rootName, depth: 0 },
        ];
        const visited = new Set();
        while (queue.length > 0) {
            const { name, depth } = queue.shift();
            if (visited.has(name))
                continue;
            visited.add(name);
            const node = nodes[name];
            if (!node)
                continue;
            node.depth = depth;
            for (const childName of node.children) {
                if (!visited.has(childName)) {
                    queue.push({ name: childName, depth: depth + 1 });
                }
            }
        }
    }
    resolveComponentsFromPath(depPath, fileToComponents) {
        if (fileToComponents.has(depPath)) {
            return fileToComponents.get(depPath);
        }
        const extensions = ['.tsx', '.ts', '.jsx', '.js', '/index.tsx', '/index.ts', '/index.jsx', '/index.js'];
        for (const ext of extensions) {
            const key = depPath + ext;
            if (fileToComponents.has(key)) {
                return fileToComponents.get(key);
            }
        }
        return [];
    }
    normalizePath(p) {
        return p.replace(/\\/g, '/');
    }
};
exports.ComponentGraphService = ComponentGraphService;
exports.ComponentGraphService = ComponentGraphService = ComponentGraphService_1 = __decorate([
    (0, common_1.Injectable)()
], ComponentGraphService);
//# sourceMappingURL=component-graph.service.js.map