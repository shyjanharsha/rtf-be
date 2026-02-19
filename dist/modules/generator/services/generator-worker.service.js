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
var GeneratorWorkerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeneratorWorkerService = void 0;
const common_1 = require("@nestjs/common");
const ai_service_1 = require("../../ai/services/ai.service");
const prompt_builder_1 = require("../../ai/services/prompt.builder");
const storage_service_1 = require("./storage.service");
const dart_code_validator_service_1 = require("./dart-code-validator.service");
const SKIP_ROLES = new Set(['type']);
const MAX_FILE_RETRIES = 2;
let GeneratorWorkerService = GeneratorWorkerService_1 = class GeneratorWorkerService {
    constructor(aiService, promptBuilder, storage, dartValidator) {
        this.aiService = aiService;
        this.promptBuilder = promptBuilder;
        this.storage = storage;
        this.dartValidator = dartValidator;
        this.logger = new common_1.Logger(GeneratorWorkerService_1.name);
    }
    async run(input) {
        const { migrationPlan, fileSources, sessionId, outputBaseDir = './output' } = input;
        const startTime = Date.now();
        this.logger.log(`[${sessionId}] Starting generation — ${migrationPlan.totalFiles} files`);
        const convertedCodeMap = {};
        const fileResults = [];
        for (const filePlan of migrationPlan.files) {
            const result = await this.processFile(filePlan, fileSources, convertedCodeMap, sessionId, outputBaseDir, migrationPlan.flutterPackageName);
            fileResults.push(result);
            if (result.status === 'completed' && result.dartCode) {
                convertedCodeMap[filePlan.flutterFile] = result.dartCode;
                this.logger.log(`[${sessionId}] ✓ [${filePlan.order + 1}/${migrationPlan.totalFiles}] ${filePlan.reactFile}`);
            }
            else if (result.status === 'failed') {
                this.logger.error(`[${sessionId}] ✗ [${filePlan.order + 1}/${migrationPlan.totalFiles}] ${filePlan.reactFile}: ${result.error}`);
            }
            else if (result.status === 'skipped') {
                this.logger.log(`[${sessionId}] ⊘ [${filePlan.order + 1}/${migrationPlan.totalFiles}] ${filePlan.reactFile} (skipped: ${filePlan.role})`);
            }
        }
        const totalDurationMs = Date.now() - startTime;
        const completed = fileResults.filter((r) => r.status === 'completed').length;
        const failed = fileResults.filter((r) => r.status === 'failed').length;
        const skipped = fileResults.filter((r) => r.status === 'skipped').length;
        const failedFiles = fileResults
            .filter((r) => r.status === 'failed')
            .map((r) => r.plan.reactFile);
        const sessionResult = {
            sessionId,
            outputDir: this.storage.sessionOutputDir(sessionId, outputBaseDir),
            fileResults,
            stats: { total: migrationPlan.totalFiles, completed, failed, skipped },
            success: failed === 0,
            failedFiles,
            totalDurationMs,
            completedAt: new Date().toISOString(),
        };
        this.logger.log(`[${sessionId}] Session complete in ${totalDurationMs}ms — ` +
            `${completed} ok / ${failed} failed / ${skipped} skipped`);
        return sessionResult;
    }
    async processFile(filePlan, fileSources, convertedCodeMap, sessionId, outputBaseDir, flutterPackageName) {
        const fileStart = Date.now();
        if (SKIP_ROLES.has(filePlan.role)) {
            return this.makeResult(filePlan, 'skipped', null, null, 0, null, Date.now() - fileStart);
        }
        const reactSourceCode = fileSources[filePlan.reactFile];
        if (!reactSourceCode) {
            return this.makeResult(filePlan, 'failed', null, null, 1, `Source code not found for file: "${filePlan.reactFile}"`, Date.now() - fileStart);
        }
        const dependencyDartCodes = {};
        for (const depFile of filePlan.dependencies) {
            if (convertedCodeMap[depFile]) {
                dependencyDartCodes[depFile] = convertedCodeMap[depFile];
            }
        }
        let lastError = null;
        let attempts = 0;
        for (let attempt = 1; attempt <= MAX_FILE_RETRIES; attempt++) {
            attempts = attempt;
            try {
                const dartCode = await this.convertFile({
                    reactFile: filePlan.reactFile,
                    flutterFile: filePlan.flutterFile,
                    dartClassName: filePlan.dartClassName,
                    widgetType: filePlan.widgetType,
                    stateStrategy: filePlan.stateStrategy,
                    role: filePlan.role,
                    flutterPackageName,
                    notes: filePlan.notes,
                    reactSourceCode,
                    dependencyDartCodes,
                });
                const writtenPath = this.storage.writeDartFile(sessionId, filePlan.flutterFile, dartCode, outputBaseDir);
                return this.makeResult(filePlan, 'completed', dartCode, writtenPath, attempts, null, Date.now() - fileStart);
            }
            catch (err) {
                lastError = err.message;
                this.logger.warn(`[${sessionId}] Attempt ${attempt}/${MAX_FILE_RETRIES} failed for "${filePlan.reactFile}": ${err.message}`);
            }
        }
        return this.makeResult(filePlan, 'failed', null, null, attempts, lastError, Date.now() - fileStart);
    }
    async convertFile(ctx) {
        const prompt = this.promptBuilder.buildFlutterGeneratorPrompt(ctx);
        const rawDart = await this.aiService.callOpenAI(prompt, {
            jsonMode: false,
            temperature: 0,
            seed: this.deterministicSeed(ctx.reactFile),
            model: 'gpt-4o',
        });
        const cleanDart = this.dartValidator.sanitizeAndValidate(rawDart, {
            reactFile: ctx.reactFile,
            dartClassName: ctx.dartClassName,
            widgetType: ctx.widgetType,
        });
        return cleanDart;
    }
    makeResult(plan, status, dartCode, writtenPath, attempts, error, durationMs) {
        return { plan, status, dartCode, writtenPath, attempts, error, durationMs };
    }
    deterministicSeed(str) {
        let hash = 5381;
        for (let i = 0; i < str.length; i++) {
            hash = (hash * 33) ^ str.charCodeAt(i);
        }
        return Math.abs(hash) % 2147483647;
    }
};
exports.GeneratorWorkerService = GeneratorWorkerService;
exports.GeneratorWorkerService = GeneratorWorkerService = GeneratorWorkerService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [ai_service_1.AiService,
        prompt_builder_1.PromptBuilder,
        storage_service_1.StorageService,
        dart_code_validator_service_1.DartCodeValidator])
], GeneratorWorkerService);
//# sourceMappingURL=generator-worker.service.js.map