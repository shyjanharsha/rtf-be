import { Injectable, Logger } from '@nestjs/common';
import { AiService } from '../../ai/services/ai.service';
import { PromptBuilder } from '../../ai/services/prompt.builder';
import { MigrationPlanValidator } from './migration-plan-validator.service';
import { ProjectAnalysis } from '../../analysis/interfaces/analysis.interfaces';
import { MigrationPlan } from '../interfaces/migration-plan.interfaces';

@Injectable()
export class MigrationPlannerService {
    private readonly logger = new Logger(MigrationPlannerService.name);

    constructor(
        private readonly aiService: AiService,
        private readonly promptBuilder: PromptBuilder,
        private readonly validator: MigrationPlanValidator,
    ) { }

    /**
     * Stage 2 main entry point.
     *
     * Flow:
     *   1. Derive flutter package name (caller-supplied or inferred from root file)
     *   2. Build the migration plan prompt from the Stage-1 analysis
     *   3. Call OpenAI in JSON mode (temperature=0, seed fixed for determinism)
     *   4. Validate + repair the AI response via MigrationPlanValidator
     *   5. Return the typed MigrationPlan
     *
     * @param analysis          The ProjectAnalysis output from Stage 1.
     * @param flutterPackageName  Optional override; inferred if omitted.
     */
    async plan(
        analysis: ProjectAnalysis,
        flutterPackageName?: string,
    ): Promise<MigrationPlan> {
        const packageName =
            flutterPackageName || this.inferPackageName(analysis.rootFile);

        this.logger.log(
            `Starting migration planning — ${analysis.totalFiles} files, package="${packageName}"`,
        );

        // ── Build prompt ────────────────────────────────────────────────────────
        const prompt = this.promptBuilder.buildMigrationPlanPrompt(
            analysis,
            packageName,
        );

        this.logger.debug(`Prompt length: ${prompt.length} chars`);

        // ── Call AI (JSON mode, temperature=0) ──────────────────────────────────
        // We pass a deterministic seed derived from the root file path so that
        // re-running with the same project produces the same plan.
        const seed = this.deterministicSeed(analysis.rootFile);

        const rawResponse = await this.aiService.callOpenAI(prompt, {
            jsonMode: true,
            temperature: 0,
            seed,
            model: 'gpt-4o',
        });

        this.logger.debug(
            `AI raw response (first 300 chars): ${rawResponse.slice(0, 300)}`,
        );

        // ── Validate + repair ───────────────────────────────────────────────────
        // The validator will:
        //   - Strip markdown fences
        //   - Parse JSON (throws on invalid JSON)
        //   - Assert required top-level fields
        //   - Assert required per-file fields
        //   - Repair: force root=order 0, ensure arrays exist, normalise names
        //   - Sort files by order
        const plan = this.validator.parseAndValidate(rawResponse);

        this.logger.log(
            `Migration plan ready: ${plan.files.length} files, ` +
            `strategy=${plan.flutterStateStrategy}, ` +
            `routes=${plan.flutterRoutes.length}`,
        );

        return plan;
    }

    // ── Private helpers ────────────────────────────────────────────────────────

    /**
     * Infer a snake_case Flutter package name from the root file path.
     * e.g. "src/index.tsx" → "my_app"
     *      "packages/my-cool-app/src/index.tsx" → "my_cool_app"
     */
    private inferPackageName(rootFile: string): string {
        const parts = rootFile.split('/').filter(Boolean);

        // Try common project-name segments (everything before src/)
        const srcIdx = parts.indexOf('src');
        if (srcIdx > 0) {
            const candidate = parts[srcIdx - 1];
            return this.toSnakeCase(candidate);
        }

        // Fallback: use the first path segment if it looks like a name
        if (parts.length > 1 && parts[0] !== '.' && parts[0] !== '..') {
            return this.toSnakeCase(parts[0]);
        }

        return 'my_app';
    }

    /** Stable integer seed from a string (djb2 hash). */
    private deterministicSeed(str: string): number {
        let hash = 5381;
        for (let i = 0; i < str.length; i++) {
            hash = (hash * 33) ^ str.charCodeAt(i);
        }
        return Math.abs(hash) % 2147483647; // keep within 32-bit signed range
    }

    private toSnakeCase(str: string): string {
        return str
            .replace(/([A-Z])/g, '_$1')
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, '_')
            .replace(/^_/, '')
            .replace(/_+/g, '_');
    }
}
