import { AnalyzeProjectInput, ProjectAnalysis } from '../interfaces/analysis.interfaces';
import { AstAnalyzerService } from './ast-analyzer.service';
import { RouteExtractorService } from './route-extractor.service';
import { StateDetectorService } from './state-detector.service';
import { ComponentGraphService } from './component-graph.service';
export declare class ReactAnalyzerService {
    private readonly astAnalyzer;
    private readonly routeExtractor;
    private readonly stateDetector;
    private readonly componentGraph;
    private readonly logger;
    constructor(astAnalyzer: AstAnalyzerService, routeExtractor: RouteExtractorService, stateDetector: StateDetectorService, componentGraph: ComponentGraphService);
    analyze(input: AnalyzeProjectInput): Promise<ProjectAnalysis>;
    private detectUnsupportedPatterns;
}
