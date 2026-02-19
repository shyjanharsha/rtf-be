import { Injectable, Logger } from '@nestjs/common';
import { MigrationPlan, FileMigrationPlan } from '../interfaces/migration-plan.interfaces';

/**
 * Validates and sanitises the raw JSON string returned by the
 * Migration Planner AI before it is used downstream.
 *
 * Validation is intentionally structural — we check the shape of the JSON
 * rather than every field value, so we don't reject partially-valid plans
 * that only a human would notice are wrong.
 */
@Injectable()
export class MigrationPlanValidator {
    private readonly logger = new Logger(MigrationPlanValidator.name);

    // ── Public API ─────────────────────────────────────────────────────────────

    /**
     * Strip markdown fences, parse as JSON, validate shape, repair minor issues.
     * Throws if the result is unrecoverable.
     */
    parseAndValidate(rawAiResponse: string): MigrationPlan {
        const cleaned = this.stripMarkdown(rawAiResponse);

        let parsed: any;
        try {
            parsed = JSON.parse(cleaned);
        } catch (err) {
            this.logger.error(`AI returned non-JSON: ${cleaned.slice(0, 300)}`);
            throw new Error(`Migration Planner AI returned invalid JSON: ${err.message}`);
        }

        this.validateTopLevel(parsed);
        this.validateFiles(parsed.files);
        const repaired = this.repair(parsed);

        this.logger.log(
            `Migration plan validated: ${repaired.files.length} files, strategy=${repaired.flutterStateStrategy}`,
        );

        return repaired as MigrationPlan;
    }

    // ── Private validators ─────────────────────────────────────────────────────

    private stripMarkdown(raw: string): string {
        return raw
            .replace(/^```(?:json)?\s*/im, '')
            .replace(/```\s*$/im, '')
            .trim();
    }

    /** Asserts that top-level required keys exist and have the right types. */
    private validateTopLevel(obj: any): void {
        const required: Record<string, string> = {
            flutterPackageName: 'string',
            flutterStateStrategy: 'string',
            files: 'array',
        };

        for (const [key, expectedType] of Object.entries(required)) {
            if (obj[key] === undefined || obj[key] === null) {
                throw new Error(`Migration plan missing required field: "${key}"`);
            }
            const actualType = Array.isArray(obj[key]) ? 'array' : typeof obj[key];
            if (actualType !== expectedType) {
                throw new Error(
                    `Migration plan field "${key}" must be ${expectedType}, got ${actualType}`,
                );
            }
        }

        if ((obj.files as any[]).length === 0) {
            throw new Error('Migration plan "files" array is empty');
        }
    }

    /** Validates each FileMigrationPlan entry. */
    private validateFiles(files: any[]): void {
        const requiredFileFields: Record<string, string> = {
            order: 'number',
            role: 'string',
            reactFile: 'string',
            flutterFile: 'string',
            dartClassName: 'string',
            widgetType: 'string',
            stateStrategy: 'string',
        };

        files.forEach((file, idx) => {
            for (const [key, expectedType] of Object.entries(requiredFileFields)) {
                if (file[key] === undefined || file[key] === null) {
                    throw new Error(
                        `files[${idx}] is missing required field "${key}" (reactFile: ${file.reactFile ?? 'unknown'})`,
                    );
                }
                if (typeof file[key] !== expectedType) {
                    throw new Error(
                        `files[${idx}].${key} must be ${expectedType} (reactFile: ${file.reactFile ?? 'unknown'})`,
                    );
                }
            }
        });
    }

    /**
     * Repair minor issues without throwing.
     * - Ensures root file is always order=0
     * - Ensures dependencies[] is always an array
     * - Normalises snake_case package name
     * - Ensures pubspecDependencies[] exists
     * - Ensures flutterRoutes[] exists
     */
    private repair(plan: any): any {
        // Normalise package name to snake_case
        plan.flutterPackageName = this.toSnakeCase(plan.flutterPackageName);

        // Ensure arrays exist
        plan.pubspecDependencies = Array.isArray(plan.pubspecDependencies)
            ? plan.pubspecDependencies
            : [];
        plan.flutterRoutes = Array.isArray(plan.flutterRoutes)
            ? plan.flutterRoutes
            : [];

        // Ensure every file has a dependencies array and notes string
        plan.files = (plan.files as any[]).map((f) => ({
            ...f,
            dependencies: Array.isArray(f.dependencies) ? f.dependencies : [],
            notes: typeof f.notes === 'string' ? f.notes : '',
        }));

        // Guarantee the root file has order=0
        const rootFile = plan.files.find(
            (f: any) => f.role === 'root' || f.flutterFile?.includes('main.dart'),
        );
        if (rootFile && rootFile.order !== 0) {
            this.logger.warn(
                `Root file "${rootFile.reactFile}" had order=${rootFile.order}. Forcing to 0.`,
            );
            rootFile.order = 0;

            // Shift any other order-0 files up
            plan.files.forEach((f: any) => {
                if (f !== rootFile && f.order === 0) f.order = 1;
            });
        }

        // Sort by order ascending for determinism
        plan.files.sort((a: any, b: any) => a.order - b.order);

        // Stamp metadata
        plan.totalFiles = plan.files.length;
        plan.plannedAt = new Date().toISOString();
        plan.generatedBy = plan.generatedBy ?? 'gpt-4o';

        return plan;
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
