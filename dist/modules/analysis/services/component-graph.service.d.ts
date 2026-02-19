import { ComponentGraph, FileAnalysisResult, RoutingAnalysis } from '../interfaces/analysis.interfaces';
export declare class ComponentGraphService {
    private readonly logger;
    build(fileAnalyses: FileAnalysisResult[], routing: RoutingAnalysis, rootFilePath: string): ComponentGraph;
    private detectRootComponent;
    private computeDepths;
    private resolveComponentsFromPath;
    private normalizePath;
}
