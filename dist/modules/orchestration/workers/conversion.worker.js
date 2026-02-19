"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var ConversionWorker_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConversionWorker = void 0;
const bull_1 = require("@nestjs/bull");
const common_1 = require("@nestjs/common");
const conversion_queue_1 = require("../queues/conversion.queue");
const zip_service_1 = require("../services/zip.service");
const upload_service_1 = require("../services/upload.service");
const job_status_service_1 = require("../services/job-status.service");
const react_analyzer_service_1 = require("../../analysis/services/react-analyzer.service");
const migration_planner_service_1 = require("../../planning/services/migration-planner.service");
const generator_worker_service_1 = require("../../generator/services/generator-worker.service");
const PROGRESS = {
    EXTRACT: 10,
    ANALYZE: 30,
    PLAN: 50,
    GENERATE_START: 55,
    GENERATE_END: 90,
    ZIP: 95,
    DONE: 100,
};
let ConversionWorker = ConversionWorker_1 = class ConversionWorker {
    constructor(zipService, uploadService, statusService, analyzer, planner, generator) {
        this.zipService = zipService;
        this.uploadService = uploadService;
        this.statusService = statusService;
        this.analyzer = analyzer;
        this.planner = planner;
        this.generator = generator;
        this.logger = new common_1.Logger(ConversionWorker_1.name);
    }
    async process(job) {
        const { jobId, uploadPath, rootFilePath, flutterPackageName } = job.data;
        this.logger.log(`[${jobId}] Worker started — BullMQ job #${job.id}`);
        let extractDir = null;
        try {
            this.statusService.update(jobId, 'extracting', PROGRESS.EXTRACT, 'Extracting uploaded zip');
            await job.progress(PROGRESS.EXTRACT);
            extractDir = this.zipService.extract(uploadPath, jobId);
            const resolvedRootFile = rootFilePath || this.zipService.detectRootFile(extractDir);
            if (!resolvedRootFile) {
                throw new Error('Could not determine the React project root file. ' +
                    'Please pass rootFilePath explicitly.');
            }
            this.logger.log(`[${jobId}] Root file: ${resolvedRootFile}`);
            const sourceFiles = this.zipService.readExtractedSourceFiles(extractDir);
            if (sourceFiles.length === 0) {
                throw new Error('No JS/TS source files found in the uploaded zip');
            }
            this.logger.log(`[${jobId}] Found ${sourceFiles.length} source files`);
            this.statusService.update(jobId, 'analyzing', PROGRESS.ANALYZE, `Analyzing ${sourceFiles.length} React/TS files`, { filesTotal: sourceFiles.length });
            await job.progress(PROGRESS.ANALYZE);
            const analysis = await this.analyzer.analyze({
                files: sourceFiles,
                rootFilePath: resolvedRootFile,
            });
            this.logger.log(`[${jobId}] Analysis complete — ${analysis.componentGraph.totalComponents} components, ` +
                `strategy=${analysis.state.strategy}`);
            this.statusService.update(jobId, 'planning', PROGRESS.PLAN, 'AI generating migration plan');
            await job.progress(PROGRESS.PLAN);
            const migrationPlan = await this.planner.plan(analysis, flutterPackageName);
            this.logger.log(`[${jobId}] Plan complete — ${migrationPlan.totalFiles} files to generate`);
            this.statusService.update(jobId, 'generating', PROGRESS.GENERATE_START, `Generating ${migrationPlan.totalFiles} Flutter files`, { filesTotal: migrationPlan.totalFiles, filesProcessed: 0 });
            await job.progress(PROGRESS.GENERATE_START);
            const fileSources = {};
            for (const f of sourceFiles) {
                fileSources[f.path] = f.content;
            }
            const sessionResult = await this.generator.run({
                migrationPlan,
                fileSources,
                sessionId: jobId,
                outputBaseDir: './output',
            });
            this.statusService.update(jobId, 'generating', PROGRESS.GENERATE_END, `Generated ${sessionResult.stats.completed}/${migrationPlan.totalFiles} files`, {
                filesProcessed: sessionResult.stats.completed,
                filesTotal: migrationPlan.totalFiles,
            });
            await job.progress(PROGRESS.GENERATE_END);
            if (sessionResult.stats.failed > 0) {
                this.logger.warn(`[${jobId}] ${sessionResult.stats.failed} files failed to generate: ` +
                    sessionResult.failedFiles.join(', '));
            }
            this.statusService.update(jobId, 'zipping', PROGRESS.ZIP, 'Packaging Flutter project into zip');
            await job.progress(PROGRESS.ZIP);
            const outputZipPath = this.zipService.compress(sessionResult.outputDir, jobId);
            this.zipService.cleanupTmp(jobId);
            this.uploadService.cleanupUpload(uploadPath);
            this.statusService.complete(jobId, outputZipPath);
            await job.progress(PROGRESS.DONE);
            const result = {
                jobId,
                outputZipPath,
                totalFiles: migrationPlan.totalFiles,
                completedFiles: sessionResult.stats.completed,
                failedFiles: sessionResult.failedFiles,
                completedAt: new Date().toISOString(),
            };
            this.logger.log(`[${jobId}] Job COMPLETED — ` +
                `${sessionResult.stats.completed}/${migrationPlan.totalFiles} files, ` +
                `zip: ${outputZipPath}`);
            return result;
        }
        catch (err) {
            const errMsg = err instanceof Error ? err.message : String(err);
            this.logger.error(`[${jobId}] Job FAILED — ${errMsg}`, err?.stack);
            this.statusService.fail(jobId, errMsg);
            if (extractDir) {
                this.zipService.cleanupTmp(jobId);
            }
            const isLastAttempt = (job.attemptsMade + 1) >= (job.opts.attempts || 1);
            if (isLastAttempt) {
                this.uploadService.cleanupUpload(uploadPath);
            }
            else {
                this.logger.warn(`[${jobId}] Skipping upload cleanup to allow for retry #${job.attemptsMade + 1}`);
            }
            throw err;
        }
    }
};
exports.ConversionWorker = ConversionWorker;
__decorate([
    (0, bull_1.Process)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ConversionWorker.prototype, "process", null);
exports.ConversionWorker = ConversionWorker = ConversionWorker_1 = __decorate([
    (0, bull_1.Processor)(conversion_queue_1.CONVERSION_QUEUE),
    __metadata("design:paramtypes", [zip_service_1.ZipService,
        upload_service_1.UploadService,
        job_status_service_1.JobStatusService,
        react_analyzer_service_1.ReactAnalyzerService,
        migration_planner_service_1.MigrationPlannerService,
        generator_worker_service_1.GeneratorWorkerService])
], ConversionWorker);
//# sourceMappingURL=conversion.worker.js.map