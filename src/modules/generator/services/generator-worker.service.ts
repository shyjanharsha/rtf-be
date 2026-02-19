import { Injectable, Logger } from '@nestjs/common';
import { v4 as uuid } from 'uuid';
import { AiService } from '../../ai/services/ai.service';
import { PromptBuilder, FlutterGeneratorContext } from '../../ai/services/prompt.builder';
import { StorageService } from './storage.service';
import { DartCodeValidator } from './dart-code-validator.service';
import {
    StartGenerationInput,
    FileConversionResult,
    GenerationSessionResult,
    FileConversionStatus,
} from '../interfaces/generator.interfaces';
import { FileMigrationPlan } from '../../planning/interfaces/migration-plan.interfaces';

/** Roles that produce no UI and are safe to skip with a placeholder. */
const SKIP_ROLES = new Set(['type']);

/** Max per-file retries (on top of AiService's own 3 retries). */
const MAX_FILE_RETRIES = 2;

/**
 * Stage 3 — Flutter Generator Worker
 *
 * Sequential processing loop:
 *  1. Iterate files in plan order (already sorted by Stage 2)
 *  2. Build the context (source code + converted dependencies)
 *  3. Call AI via PromptBuilder + AiService
 *  4. Validate Dart output via DartCodeValidator
 *  5. Write to disk via StorageService
 *  6. Accumulate results; retry on failure up to MAX_FILE_RETRIES
 *  7. Return a full GenerationSessionResult
 */
@Injectable()
export class GeneratorWorkerService {
    private readonly logger = new Logger(GeneratorWorkerService.name);

    constructor(
        private readonly aiService: AiService,
        private readonly promptBuilder: PromptBuilder,
        private readonly storage: StorageService,
        private readonly dartValidator: DartCodeValidator,
    ) { }

    /**
     * Run a full generation session.
     * Processes every file in migrationPlan.files sequentially.
     */
    async run(input: StartGenerationInput): Promise<GenerationSessionResult> {
        const { migrationPlan, fileSources, sessionId, outputBaseDir = './output' } = input;
        const startTime = Date.now();

        this.logger.log(
            `[${sessionId}] Starting generation — ${migrationPlan.totalFiles} files`,
        );

        // Map of flutterFile → dart code for dependency context injection
        const convertedCodeMap: Record<string, string> = {};
        const fileResults: FileConversionResult[] = [];

        // ── Sequential processing loop ─────────────────────────────────────────
        for (const filePlan of migrationPlan.files) {
            const result = await this.processFile(
                filePlan,
                fileSources,
                convertedCodeMap,
                sessionId,
                outputBaseDir,
                migrationPlan.flutterPackageName,
            );

            fileResults.push(result);

            // If conversion succeeded, make it available to subsequent files
            if (result.status === 'completed' && result.dartCode) {
                convertedCodeMap[filePlan.flutterFile] = result.dartCode;
                this.logger.log(
                    `[${sessionId}] ✓ [${filePlan.order + 1}/${migrationPlan.totalFiles}] ${filePlan.reactFile}`,
                );
            } else if (result.status === 'failed') {
                this.logger.error(
                    `[${sessionId}] ✗ [${filePlan.order + 1}/${migrationPlan.totalFiles}] ${filePlan.reactFile}: ${result.error}`,
                );
                // Continue — do not abort the session on a single file failure
            } else if (result.status === 'skipped') {
                this.logger.log(
                    `[${sessionId}] ⊘ [${filePlan.order + 1}/${migrationPlan.totalFiles}] ${filePlan.reactFile} (skipped: ${filePlan.role})`,
                );
            }
        }

        // ── Assemble session result ────────────────────────────────────────────
        const totalDurationMs = Date.now() - startTime;
        const completed = fileResults.filter((r) => r.status === 'completed').length;
        const failed = fileResults.filter((r) => r.status === 'failed').length;
        const skipped = fileResults.filter((r) => r.status === 'skipped').length;
        const failedFiles = fileResults
            .filter((r) => r.status === 'failed')
            .map((r) => r.plan.reactFile);

        const sessionResult: GenerationSessionResult = {
            sessionId,
            outputDir: this.storage.sessionOutputDir(sessionId, outputBaseDir),
            fileResults,
            stats: { total: migrationPlan.totalFiles, completed, failed, skipped },
            success: failed === 0,
            failedFiles,
            totalDurationMs,
            completedAt: new Date().toISOString(),
        };

        this.logger.log(
            `[${sessionId}] Session complete in ${totalDurationMs}ms — ` +
            `${completed} ok / ${failed} failed / ${skipped} skipped`,
        );

        return sessionResult;
    }

    // ────────────────────────────────────────────────────────────────────────────
    // Private: process a single file (with retry)
    // ────────────────────────────────────────────────────────────────────────────

    private async processFile(
        filePlan: FileMigrationPlan,
        fileSources: Record<string, string>,
        convertedCodeMap: Record<string, string>,
        sessionId: string,
        outputBaseDir: string,
        flutterPackageName: string,
    ): Promise<FileConversionResult> {
        const fileStart = Date.now();

        // ── Skip 'type' files ────────────────────────────────────────────────
        if (SKIP_ROLES.has(filePlan.role)) {
            return this.makeResult(filePlan, 'skipped', null, null, 0, null, Date.now() - fileStart);
        }

        const reactSourceCode = fileSources[filePlan.reactFile];
        if (!reactSourceCode) {
            return this.makeResult(
                filePlan,
                'failed',
                null,
                null,
                1,
                `Source code not found for file: "${filePlan.reactFile}"`,
                Date.now() - fileStart,
            );
        }

        // ── Build dependency context (from already-converted files) ──────────
        const dependencyDartCodes: Record<string, string> = {};
        for (const depFile of filePlan.dependencies) {
            if (convertedCodeMap[depFile]) {
                dependencyDartCodes[depFile] = convertedCodeMap[depFile];
            }
        }

        // ── Retry loop ───────────────────────────────────────────────────────
        let lastError: string | null = null;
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

                const writtenPath = this.storage.writeDartFile(
                    sessionId,
                    filePlan.flutterFile,
                    dartCode,
                    outputBaseDir,
                );

                return this.makeResult(filePlan, 'completed', dartCode, writtenPath, attempts, null, Date.now() - fileStart);
            } catch (err) {
                lastError = err.message;
                this.logger.warn(
                    `[${sessionId}] Attempt ${attempt}/${MAX_FILE_RETRIES} failed for "${filePlan.reactFile}": ${err.message}`,
                );
            }
        }

        return this.makeResult(filePlan, 'failed', null, null, attempts, lastError, Date.now() - fileStart);
    }

    // ────────────────────────────────────────────────────────────────────────────
    // Private: single AI call + validation for one file
    // ────────────────────────────────────────────────────────────────────────────

    private async convertFile(ctx: FlutterGeneratorContext): Promise<string> {
        const prompt = this.promptBuilder.buildFlutterGeneratorPrompt(ctx);

        const rawDart = await this.aiService.callOpenAI(prompt, {
            jsonMode: false,
            temperature: 0,
            seed: this.deterministicSeed(ctx.reactFile),
            model: 'gpt-4o',
        });

        // Validate and sanitise the Dart output
        const cleanDart = this.dartValidator.sanitizeAndValidate(rawDart, {
            reactFile: ctx.reactFile,
            dartClassName: ctx.dartClassName,
            widgetType: ctx.widgetType,
        });

        return cleanDart;
    }

    // ────────────────────────────────────────────────────────────────────────────
    // Private helpers
    // ────────────────────────────────────────────────────────────────────────────

    private makeResult(
        plan: FileMigrationPlan,
        status: FileConversionStatus,
        dartCode: string | null,
        writtenPath: string | null,
        attempts: number,
        error: string | null,
        durationMs: number,
    ): FileConversionResult {
        return { plan, status, dartCode, writtenPath, attempts, error, durationMs };
    }

    /** djb2 hash for a deterministic seed per file. */
    private deterministicSeed(str: string): number {
        let hash = 5381;
        for (let i = 0; i < str.length; i++) {
            hash = (hash * 33) ^ str.charCodeAt(i);
        }
        return Math.abs(hash) % 2147483647;
    }
}
