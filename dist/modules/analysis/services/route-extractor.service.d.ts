import { RoutingAnalysis, FileAnalysisResult } from '../interfaces/analysis.interfaces';
export declare class RouteExtractorService {
    private readonly logger;
    extract(fileAnalyses: FileAnalysisResult[], fileSources: Map<string, string>): RoutingAnalysis;
    private detectLibrary;
    private extractRoutesFromFile;
    private extractJSXRoute;
    private extractObjectRoute;
}
