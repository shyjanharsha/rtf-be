// ─────────────────────────────────────────────────────────────────────────────
// Input types
// ─────────────────────────────────────────────────────────────────────────────

/**
 * A single file entry from the project file tree the client sends.
 */
export interface ProjectFileEntry {
    /** Relative path from project root, e.g. "src/pages/Home.tsx" */
    path: string;
    /** Full source code content of the file */
    content: string;
}

/**
 * The raw input payload the AnalysisController / service accepts.
 */
export interface AnalyzeProjectInput {
    /** Every source file in the project. */
    files: ProjectFileEntry[];
    /**
     * Relative path of the root/entry file within `files`.
     * e.g. "src/index.tsx" or "src/main.tsx"
     */
    rootFilePath: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// AST-level building blocks
// ─────────────────────────────────────────────────────────────────────────────

/** A single import statement extracted from a file. */
export interface ImportRecord {
    /** The import source string exactly as written, e.g. "react-router-dom" */
    source: string;
    /** Named specifiers: import { A, B } → ["A", "B"] */
    specifiers: string[];
    /** Default specifier: import React → "React" */
    defaultSpecifier: string | null;
    /** Namespace specifier: import * as X → "X" */
    namespaceSpecifier: string | null;
    /** true if this resolves to a project-local file */
    isLocal: boolean;
}

/** A single export found in a file. */
export interface ExportRecord {
    /** The exported name. "__default__" for a default export. */
    name: string;
    kind: 'default' | 'named';
}

/** A React component detected in a file. */
export interface ComponentRecord {
    /** PascalCase component name */
    name: string;
    /** How the component was declared */
    declarationType: 'function' | 'arrowFunction' | 'classComponent';
    /** true if the component uses any React hooks */
    hasHooks: boolean;
    /** true if the component uses useState or useReducer */
    hasLocalState: boolean;
    /** true if the component accesses a Context via useContext */
    usesContext: boolean;
    /** Hooks found: ["useState", "useEffect", ...] */
    hooksUsed: string[];
    /** true if JSX is returned */
    returnsJSX: boolean;
    /** Props parameter names as found in AST */
    props: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Per-file analysis result
// ─────────────────────────────────────────────────────────────────────────────

export interface FileAnalysisResult {
    /** Relative path from project root */
    path: string;
    imports: ImportRecord[];
    exports: ExportRecord[];
    components: ComponentRecord[];
    /** Local file paths this file imports from (resolved relative paths) */
    localDependencies: string[];
    /** true if this file contains JSX elements */
    hasJSX: boolean;
    /** true if TypeScript syntax was found */
    isTypeScript: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// Routing
// ─────────────────────────────────────────────────────────────────────────────

/** Identifies which routing library (if any) the project uses. */
export type RouterLibrary =
    | 'react-router-dom'
    | '@tanstack/router'
    | 'next/router'
    | 'wouter'
    | 'none';

/** A single route definition extracted from JSX/config. */
export interface RouteDefinition {
    /** URL path pattern, e.g. "/users/:id" */
    path: string;
    /** PascalCase component name rendered for this route */
    component: string;
    /** Relative file path where the component lives */
    componentFile: string | null;
    /** Whether this is a parent layout route */
    isLayout: boolean;
    /** Nested child routes, if any */
    children: RouteDefinition[];
}

export interface RoutingAnalysis {
    library: RouterLibrary;
    routes: RouteDefinition[];
    /** File(s) where route config was found */
    configFiles: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// State management
// ─────────────────────────────────────────────────────────────────────────────

export type StateManagementStrategy =
    | 'none'
    | 'useState-only'
    | 'context-api'
    | 'redux'
    | 'zustand'
    | 'jotai'
    | 'recoil'
    | 'mobx'
    | 'mixed';

export interface StateAnalysis {
    /** Primary strategy detected */
    strategy: StateManagementStrategy;
    /** All state-related npm packages detected in imports */
    libraries: string[];
    /** Files that set up state providers/stores */
    storeFiles: string[];
    /** Total number of useState calls across project */
    useStateCount: number;
    /** Total number of useReducer calls across project */
    useReducerCount: number;
    /** Total number of useContext calls across project */
    useContextCount: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Component hierarchy / dependency graph
// ─────────────────────────────────────────────────────────────────────────────

export interface ComponentNode {
    /** PascalCase component name */
    name: string;
    /** Relative file path */
    file: string;
    /** Names of child components this component renders */
    children: string[];
    /** Names of parent components that render this component */
    parents: string[];
    /** How deeply nested (0 = root level) */
    depth: number;
}

export interface ComponentGraph {
    /** Map of componentName → ComponentNode */
    nodes: Record<string, ComponentNode>;
    /** The root component name derived from the root file */
    rootComponent: string | null;
    /** Total number of components found */
    totalComponents: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Top-level output
// ─────────────────────────────────────────────────────────────────────────────

/** Any pattern or usage the converter cannot handle. */
export interface UnsupportedPattern {
    file: string;
    pattern: string;
    description: string;
}

/**
 * Final structured JSON returned by the React Analyzer.
 * This is the output of Stage 1 — consumed by Stage 2 (Migration Planner).
 */
export interface ProjectAnalysis {
    /** Relative path of the identified root/entry file */
    rootFile: string;
    /** All files analyzed (excludes non-JS/TS files) */
    fileAnalyses: FileAnalysisResult[];
    routing: RoutingAnalysis;
    state: StateAnalysis;
    componentGraph: ComponentGraph;
    /** Patterns detected that may require manual migration */
    unsupportedPatterns: UnsupportedPattern[];
    /** Total source files analyzed */
    totalFiles: number;
    /** ISO timestamp of when analysis ran */
    analyzedAt: string;
}
