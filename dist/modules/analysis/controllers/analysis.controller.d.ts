import { ReactAnalyzerService } from '../services/react-analyzer.service';
import { AnalyzeProjectDto } from '../dto/analyze-project.dto';
import { ProjectAnalysis } from '../interfaces/analysis.interfaces';
export declare class AnalysisController {
    private readonly analyzerService;
    private readonly logger;
    constructor(analyzerService: ReactAnalyzerService);
    analyze(dto: AnalyzeProjectDto): Promise<ProjectAnalysis>;
}
