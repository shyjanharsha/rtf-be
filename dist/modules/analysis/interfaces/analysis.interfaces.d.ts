export interface ProjectFileEntry {
    path: string;
    content: string;
}
export interface AnalyzeProjectInput {
    files: ProjectFileEntry[];
    rootFilePath: string;
}
export interface ImportRecord {
    source: string;
    specifiers: string[];
    defaultSpecifier: string | null;
    namespaceSpecifier: string | null;
    isLocal: boolean;
}
export interface ExportRecord {
    name: string;
    kind: 'default' | 'named';
}
export interface ComponentRecord {
    name: string;
    declarationType: 'function' | 'arrowFunction' | 'classComponent';
    hasHooks: boolean;
    hasLocalState: boolean;
    usesContext: boolean;
    hooksUsed: string[];
    returnsJSX: boolean;
    props: string[];
}
export interface FileAnalysisResult {
    path: string;
    imports: ImportRecord[];
    exports: ExportRecord[];
    components: ComponentRecord[];
    localDependencies: string[];
    hasJSX: boolean;
    isTypeScript: boolean;
}
export type RouterLibrary = 'react-router-dom' | '@tanstack/router' | 'next/router' | 'wouter' | 'none';
export interface RouteDefinition {
    path: string;
    component: string;
    componentFile: string | null;
    isLayout: boolean;
    children: RouteDefinition[];
}
export interface RoutingAnalysis {
    library: RouterLibrary;
    routes: RouteDefinition[];
    configFiles: string[];
}
export type StateManagementStrategy = 'none' | 'useState-only' | 'context-api' | 'redux' | 'zustand' | 'jotai' | 'recoil' | 'mobx' | 'mixed';
export interface StateAnalysis {
    strategy: StateManagementStrategy;
    libraries: string[];
    storeFiles: string[];
    useStateCount: number;
    useReducerCount: number;
    useContextCount: number;
}
export interface ComponentNode {
    name: string;
    file: string;
    children: string[];
    parents: string[];
    depth: number;
}
export interface ComponentGraph {
    nodes: Record<string, ComponentNode>;
    rootComponent: string | null;
    totalComponents: number;
}
export interface UnsupportedPattern {
    file: string;
    pattern: string;
    description: string;
}
export interface ProjectAnalysis {
    rootFile: string;
    fileAnalyses: FileAnalysisResult[];
    routing: RoutingAnalysis;
    state: StateAnalysis;
    componentGraph: ComponentGraph;
    unsupportedPatterns: UnsupportedPattern[];
    totalFiles: number;
    analyzedAt: string;
}
