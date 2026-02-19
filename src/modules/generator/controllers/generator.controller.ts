import {
    Controller,
    Post,
    Body,
    Logger,
    UsePipes,
    ValidationPipe,
    HttpCode,
    HttpStatus,
    Get,
    Param,
} from '@nestjs/common';
import { v4 as uuid } from 'uuid';
import { GeneratorWorkerService } from '../services/generator-worker.service';
import { StorageService } from '../services/storage.service';
import { StartGenerationDto } from '../dto/start-generation.dto';
import { GenerationSessionResult } from '../interfaces/generator.interfaces';

@Controller('generator')
export class GeneratorController {
    private readonly logger = new Logger(GeneratorController.name);

    constructor(
        private readonly worker: GeneratorWorkerService,
        private readonly storage: StorageService,
    ) { }

    /**
     * POST /generator/start
     *
     * Accepts a MigrationPlan + fileSources map.
     * Runs the full sequential file conversion session synchronously.
     * Returns a GenerationSessionResult with per-file status.
     *
     * Note: This is a long-running operation. For production use, this should
     * be moved to a BullMQ worker. The sync response is appropriate for the
     * MVP / development stage.
     */
    @Post('start')
    @HttpCode(HttpStatus.OK)
    @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
    async start(
        @Body() dto: StartGenerationDto,
    ): Promise<GenerationSessionResult> {
        const sessionId = dto.sessionId || uuid();

        this.logger.log(
            `Generator session ${sessionId} — ` +
            `${dto.migrationPlan.files.length} files, ` +
            `package="${dto.migrationPlan.flutterPackageName}"`,
        );

        return this.worker.run({
            migrationPlan: dto.migrationPlan as any,
            fileSources: dto.fileSources,
            sessionId,
            outputBaseDir: dto.outputBaseDir,
        });
    }

    /**
     * GET /generator/session/:sessionId/files
     *
     * Lists all files written for a completed session.
     * Useful for integration tests and orchestration polling.
     */
    @Get('session/:sessionId/files')
    listSessionFiles(
        @Param('sessionId') sessionId: string,
    ): { sessionId: string; files: string[] } {
        const dir = this.storage.sessionOutputDir(sessionId);
        const files = this.storage.listFiles(dir);
        return { sessionId, files };
    }
}
