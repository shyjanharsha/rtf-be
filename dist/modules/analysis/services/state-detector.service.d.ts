import { StateAnalysis, FileAnalysisResult } from '../interfaces/analysis.interfaces';
export declare class StateDetectorService {
    private readonly logger;
    detect(fileAnalyses: FileAnalysisResult[]): StateAnalysis;
    private resolvePrimaryStrategy;
}
