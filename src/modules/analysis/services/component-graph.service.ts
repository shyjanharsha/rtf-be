import { Injectable, Logger } from '@nestjs/common';
import * as path from 'path';
import {
    ComponentGraph,
    ComponentNode,
    FileAnalysisResult,
    RouteDefinition,
    RoutingAnalysis,
} from '../interfaces/analysis.interfaces';

@Injectable()
export class ComponentGraphService {
    private readonly logger = new Logger(ComponentGraphService.name);

    /**
     * Build the full component dependency graph from all file analyses.
     *
     * Strategy:
     * 1. Register every detected component as a node.
     * 2. For each file, look at its localDependencies → find components
     *    exported from those files → add parent→child edges.
     * 3. Enrich nodes with route-level metadata (which component is a route page).
     * 4. Compute depth via BFS from the root component.
     */
    build(
        fileAnalyses: FileAnalysisResult[],
        routing: RoutingAnalysis,
        rootFilePath: string,
    ): ComponentGraph {
        // ── Step 1: Map every file → exported component names ─────────────────
        const fileToComponents = new Map<string, string[]>();
        for (const fa of fileAnalyses) {
            const names = fa.components.map((c) => c.name);
            if (names.length > 0) {
                // Normalise path key
                fileToComponents.set(this.normalizePath(fa.path), names);
            }
        }

        // ── Step 2: Build nodes map ────────────────────────────────────────────
        const nodes: Record<string, ComponentNode> = {};

        for (const fa of fileAnalyses) {
            for (const comp of fa.components) {
                if (!nodes[comp.name]) {
                    nodes[comp.name] = {
                        name: comp.name,
                        file: fa.path,
                        children: [],
                        parents: [],
                        depth: -1, // computed later
                    };
                }
            }
        }

        // ── Step 3: Add edges (parent → children) ─────────────────────────────
        for (const fa of fileAnalyses) {
            if (fa.components.length === 0) continue;

            const parentNames = fa.components.map((c) => c.name);

            // For every local file this file imports, find what components live there
            for (const depPath of fa.localDependencies) {
                const normalized = this.normalizePath(depPath);
                const childNames = this.resolveComponentsFromPath(
                    normalized,
                    fileToComponents,
                );

                for (const parentName of parentNames) {
                    for (const childName of childNames) {
                        if (parentName === childName) continue;

                        // Add child edge
                        const parentNode = nodes[parentName];
                        if (parentNode && !parentNode.children.includes(childName)) {
                            parentNode.children.push(childName);
                        }

                        // Add parent edge
                        const childNode = nodes[childName];
                        if (childNode && !childNode.parents.includes(parentName)) {
                            childNode.parents.push(parentName);
                        }
                    }
                }
            }
        }

        // ── Step 4: Determine root component ─────────────────────────────────
        const rootComponent = this.detectRootComponent(
            nodes,
            fileAnalyses,
            rootFilePath,
        );

        // ── Step 5: Compute depth via BFS ─────────────────────────────────────
        if (rootComponent && nodes[rootComponent]) {
            this.computeDepths(nodes, rootComponent);
        }
        // Set depth=0 for any component that has no parents and depth still -1
        for (const node of Object.values(nodes)) {
            if (node.depth === -1 && node.parents.length === 0) {
                node.depth = 0;
            }
        }

        this.logger.log(
            `Component graph built: ${Object.keys(nodes).length} components, root=${rootComponent ?? 'unknown'}`,
        );

        return {
            nodes,
            rootComponent,
            totalComponents: Object.keys(nodes).length,
        };
    }

    // ── Private helpers ────────────────────────────────────────────────────────

    /**
     * Detect the root component from the root file.
     * Falls back to looking for "App", then any node with no parents.
     */
    private detectRootComponent(
        nodes: Record<string, ComponentNode>,
        fileAnalyses: FileAnalysisResult[],
        rootFilePath: string,
    ): string | null {
        // Primary: default export component from the root file
        const rootFile = fileAnalyses.find(
            (fa) => this.normalizePath(fa.path) === this.normalizePath(rootFilePath),
        );
        if (rootFile) {
            const defaultExport = rootFile.exports.find((e) => e.kind === 'default');
            if (defaultExport && nodes[defaultExport.name]) {
                return defaultExport.name;
            }
            // Or any component in the root file
            if (rootFile.components.length > 0) {
                return rootFile.components[0].name;
            }
        }

        // Fallback: look for "App" component
        if (nodes['App']) return 'App';

        // Fallback: first component with no parents
        const orphan = Object.values(nodes).find((n) => n.parents.length === 0);
        return orphan?.name ?? null;
    }

    /** BFS from root to assign depth values. */
    private computeDepths(
        nodes: Record<string, ComponentNode>,
        rootName: string,
    ) {
        const queue: Array<{ name: string; depth: number }> = [
            { name: rootName, depth: 0 },
        ];
        const visited = new Set<string>();

        while (queue.length > 0) {
            const { name, depth } = queue.shift()!;
            if (visited.has(name)) continue;
            visited.add(name);

            const node = nodes[name];
            if (!node) continue;
            node.depth = depth;

            for (const childName of node.children) {
                if (!visited.has(childName)) {
                    queue.push({ name: childName, depth: depth + 1 });
                }
            }
        }
    }

    /**
     * Given a normalized dep path, find all components exported from any
     * registered file that matches (with or without extension).
     */
    private resolveComponentsFromPath(
        depPath: string,
        fileToComponents: Map<string, string[]>,
    ): string[] {
        // Try exact match first
        if (fileToComponents.has(depPath)) {
            return fileToComponents.get(depPath)!;
        }

        // Try with common extensions appended
        const extensions = ['.tsx', '.ts', '.jsx', '.js', '/index.tsx', '/index.ts', '/index.jsx', '/index.js'];
        for (const ext of extensions) {
            const key = depPath + ext;
            if (fileToComponents.has(key)) {
                return fileToComponents.get(key)!;
            }
        }

        return [];
    }

    private normalizePath(p: string): string {
        return p.replace(/\\/g, '/');
    }
}
