import { FileMigrationPlan, MigrationPlan } from '../../planning/interfaces/migration-plan.interfaces';
export type FileConversionStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'skipped';
export interface FileConversionResult {
    plan: FileMigrationPlan;
    status: FileConversionStatus;
    dartCode: string | null;
    writtenPath: string | null;
    attempts: number;
    error: string | null;
    durationMs: number;
}
export interface GenerationStats {
    total: number;
    completed: number;
    failed: number;
    skipped: number;
}
export interface GenerationSessionResult {
    sessionId: string;
    outputDir: string;
    fileResults: FileConversionResult[];
    stats: GenerationStats;
    success: boolean;
    failedFiles: string[];
    totalDurationMs: number;
    completedAt: string;
}
export interface StartGenerationInput {
    migrationPlan: MigrationPlan;
    fileSources: Record<string, string>;
    sessionId: string;
    outputBaseDir?: string;
}
