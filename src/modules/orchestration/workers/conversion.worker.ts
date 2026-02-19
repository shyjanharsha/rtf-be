import { Processor, Process } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import {
    ConversionJobData,
    ConversionJobResult,
} from '../interfaces/conversion-job.interfaces';
import { CONVERSION_QUEUE } from '../queues/conversion.queue';
import { ZipService } from '../services/zip.service';
import { UploadService } from '../services/upload.service';
import { JobStatusService } from '../services/job-status.service';
import { ReactAnalyzerService } from '../../analysis/services/react-analyzer.service';
import { MigrationPlannerService } from '../../planning/services/migration-planner.service';
import { GeneratorWorkerService } from '../../generator/services/generator-worker.service';

/**
 * Stage progress checkpoints — percent allocated to each step.
 * Must sum to 100.
 */
const PROGRESS = {
    EXTRACT: 10,
    ANALYZE: 30,
    PLAN: 50,
    GENERATE_START: 55,
    GENERATE_END: 90,
    ZIP: 95,
    DONE: 100,
} as const;

@Processor(CONVERSION_QUEUE)
export class ConversionWorker {
    private readonly logger = new Logger(ConversionWorker.name);

    constructor(
        private readonly zipService: ZipService,
        private readonly uploadService: UploadService,
        private readonly statusService: JobStatusService,
        private readonly analyzer: ReactAnalyzerService,
        private readonly planner: MigrationPlannerService,
        private readonly generator: GeneratorWorkerService,
    ) { }

    /**
     * Main BullMQ processor.
     *
     * This is the orchestration loop — it calls each stage in order,
     * updating job status after every step. Each step may throw, and the
     * error is caught centrally so the job is reliably marked as 'failed'
     * before re-throwing (which causes BullMQ to retry or move to failed set).
     */
    @Process()
    async process(job: Job<ConversionJobData>): Promise<ConversionJobResult> {
        const { jobId, uploadPath, rootFilePath, flutterPackageName } = job.data;

        this.logger.log(`[${jobId}] Worker started — BullMQ job #${job.id}`);

        let extractDir: string | null = null;

        try {
            // ── Step 1: Extract zip ──────────────────────────────────────────────
            this.statusService.update(jobId, 'extracting', PROGRESS.EXTRACT, 'Extracting uploaded zip');
            await job.progress(PROGRESS.EXTRACT);

            extractDir = this.zipService.extract(uploadPath, jobId);

            // ── Step 2: Resolve root file ────────────────────────────────────────
            const resolvedRootFile =
                rootFilePath || this.zipService.detectRootFile(extractDir);

            if (!resolvedRootFile) {
                throw new Error(
                    'Could not determine the React project root file. ' +
                    'Please pass rootFilePath explicitly.',
                );
            }

            this.logger.log(`[${jobId}] Root file: ${resolvedRootFile}`);

            // ── Step 3: Read source files ────────────────────────────────────────
            const sourceFiles = this.zipService.readExtractedSourceFiles(extractDir);

            if (sourceFiles.length === 0) {
                throw new Error('No JS/TS source files found in the uploaded zip');
            }

            this.logger.log(`[${jobId}] Found ${sourceFiles.length} source files`);

            // ── Step 4: Stage 1 — React Analyzer ────────────────────────────────
            this.statusService.update(
                jobId, 'analyzing', PROGRESS.ANALYZE,
                `Analyzing ${sourceFiles.length} React/TS files`,
                { filesTotal: sourceFiles.length },
            );
            await job.progress(PROGRESS.ANALYZE);

            const analysis = await this.analyzer.analyze({
                files: sourceFiles,
                rootFilePath: resolvedRootFile,
            });

            this.logger.log(
                `[${jobId}] Analysis complete — ${analysis.componentGraph.totalComponents} components, ` +
                `strategy=${analysis.state.strategy}`,
            );

            // ── Step 5: Stage 2 — Migration Planner ─────────────────────────────
            this.statusService.update(
                jobId, 'planning', PROGRESS.PLAN,
                'AI generating migration plan',
            );
            await job.progress(PROGRESS.PLAN);

            const migrationPlan = await this.planner.plan(analysis, flutterPackageName);

            this.logger.log(
                `[${jobId}] Plan complete — ${migrationPlan.totalFiles} files to generate`,
            );

            // ── Step 6: Stage 3 — Flutter Generator ─────────────────────────────
            this.statusService.update(
                jobId, 'generating', PROGRESS.GENERATE_START,
                `Generating ${migrationPlan.totalFiles} Flutter files`,
                { filesTotal: migrationPlan.totalFiles, filesProcessed: 0 },
            );
            await job.progress(PROGRESS.GENERATE_START);

            // Build the fileSources map the generator expects
            const fileSources: Record<string, string> = {};
            for (const f of sourceFiles) {
                fileSources[f.path] = f.content;
            }

            const sessionResult = await this.generator.run({
                migrationPlan,
                fileSources,
                sessionId: jobId,
                outputBaseDir: './output',
            });

            this.statusService.update(
                jobId, 'generating', PROGRESS.GENERATE_END,
                `Generated ${sessionResult.stats.completed}/${migrationPlan.totalFiles} files`,
                {
                    filesProcessed: sessionResult.stats.completed,
                    filesTotal: migrationPlan.totalFiles,
                },
            );
            await job.progress(PROGRESS.GENERATE_END);

            // Log file-level failures but do NOT abort — partial success is valid
            if (sessionResult.stats.failed > 0) {
                this.logger.warn(
                    `[${jobId}] ${sessionResult.stats.failed} files failed to generate: ` +
                    sessionResult.failedFiles.join(', '),
                );
            }

            // ── Step 7: Zip Flutter output ───────────────────────────────────────
            this.statusService.update(
                jobId, 'zipping', PROGRESS.ZIP,
                'Packaging Flutter project into zip',
            );
            await job.progress(PROGRESS.ZIP);

            const outputZipPath = this.zipService.compress(
                sessionResult.outputDir,
                jobId,
            );

            // ── Step 8: Cleanup & finalize ───────────────────────────────────────
            this.zipService.cleanupTmp(jobId);
            this.uploadService.cleanupUpload(uploadPath);

            this.statusService.complete(jobId, outputZipPath);
            await job.progress(PROGRESS.DONE);

            const result: ConversionJobResult = {
                jobId,
                outputZipPath,
                totalFiles: migrationPlan.totalFiles,
                completedFiles: sessionResult.stats.completed,
                failedFiles: sessionResult.failedFiles,
                completedAt: new Date().toISOString(),
            };

            this.logger.log(
                `[${jobId}] Job COMPLETED — ` +
                `${sessionResult.stats.completed}/${migrationPlan.totalFiles} files, ` +
                `zip: ${outputZipPath}`,
            );

            return result;
        } catch (err) {
            // ── Error path ───────────────────────────────────────────────────────
            const errMsg = err instanceof Error ? err.message : String(err);
            this.logger.error(`[${jobId}] Job FAILED — ${errMsg}`, err?.stack);

            this.statusService.fail(jobId, errMsg);

            // Clean up tmp on failure
            if (extractDir) {
                this.zipService.cleanupTmp(jobId);
            }

            // Only clean up upload if it's the last attempt or job succeeded
            const isLastAttempt = (job.attemptsMade + 1) >= (job.opts.attempts || 1);
            if (isLastAttempt) {
                this.uploadService.cleanupUpload(uploadPath);
            } else {
                this.logger.warn(`[${jobId}] Skipping upload cleanup to allow for retry #${job.attemptsMade + 1}`);
            }

            // Re-throw so BullMQ marks the job as failed and handles retries
            throw err;
        }
    }
}
