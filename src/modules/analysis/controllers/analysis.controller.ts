import {
    Controller,
    Post,
    Body,
    Logger,
    UsePipes,
    ValidationPipe,
    HttpCode,
    HttpStatus,
} from '@nestjs/common';
import { ReactAnalyzerService } from '../services/react-analyzer.service';
import { AnalyzeProjectDto } from '../dto/analyze-project.dto';
import { ProjectAnalysis } from '../interfaces/analysis.interfaces';

@Controller('analysis')
export class AnalysisController {
    private readonly logger = new Logger(AnalysisController.name);

    constructor(private readonly analyzerService: ReactAnalyzerService) { }

    /**
     * POST /analysis
     *
     * Accepts the full project file tree and root file path.
     * Returns a structured ProjectAnalysis JSON.
     * Does NOT generate any Flutter code.
     */
    @Post()
    @HttpCode(HttpStatus.OK)
    @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
    async analyze(@Body() dto: AnalyzeProjectDto): Promise<ProjectAnalysis> {
        this.logger.log(
            `Received analysis request: ${dto.files.length} files, root=${dto.rootFilePath}`,
        );
        return this.analyzerService.analyze({
            files: dto.files,
            rootFilePath: dto.rootFilePath,
        });
    }
}
