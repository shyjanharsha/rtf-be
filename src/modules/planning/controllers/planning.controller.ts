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
import { MigrationPlannerService } from '../services/migration-planner.service';
import { CreateMigrationPlanDto } from '../dto/create-migration-plan.dto';
import { MigrationPlan } from '../interfaces/migration-plan.interfaces';

@Controller('planning')
export class PlanningController {
    private readonly logger = new Logger(PlanningController.name);

    constructor(private readonly plannerService: MigrationPlannerService) { }

    /**
     * POST /planning
     *
     * Accepts the Stage-1 ProjectAnalysis JSON.
     * Returns a structured MigrationPlan JSON — the input for Stage 3.
     *
     * Does NOT generate any Flutter code.
     */
    @Post()
    @HttpCode(HttpStatus.OK)
    @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
    async createPlan(
        @Body() dto: CreateMigrationPlanDto,
    ): Promise<MigrationPlan> {
        this.logger.log(
            `Planning request: ${dto.fileAnalyses.length} files, root="${dto.rootFile}"`,
        );

        // Cast the DTO to the analysis shape the service expects
        // (DTO mirrors ProjectAnalysis but uses class-validator decorators)
        const analysis: any = {
            rootFile: dto.rootFile,
            fileAnalyses: dto.fileAnalyses,
            routing: dto.routing,
            state: dto.state,
            componentGraph: dto.componentGraph,
            totalFiles: dto.fileAnalyses.length,
            unsupportedPatterns: [],
            analyzedAt: new Date().toISOString(),
        };

        return this.plannerService.plan(analysis, dto.flutterPackageName);
    }
}
