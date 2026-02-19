import { FileMigrationPlan, MigrationPlan } from '../../planning/interfaces/migration-plan.interfaces';

// ─────────────────────────────────────────────────────────────────────────────
// Per-file conversion results
// ─────────────────────────────────────────────────────────────────────────────

export type FileConversionStatus =
    | 'pending'
    | 'processing'
    | 'completed'
    | 'failed'
    | 'skipped'; // for 'type'-role files with no UI content

/** Result of converting a single file. */
export interface FileConversionResult {
    /** The file's plan entry */
    plan: FileMigrationPlan;
    /** Current status */
    status: FileConversionStatus;
    /** The generated Dart source code (populated on 'completed') */
    dartCode: string | null;
    /** Absolute path where the Dart file was written on disk */
    writtenPath: string | null;
    /** How many AI attempts were made */
    attempts: number;
    /** Error message if status is 'failed' */
    error: string | null;
    /** How long the conversion took in milliseconds */
    durationMs: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Session-level result (returned by GeneratorWorkerService)
// ─────────────────────────────────────────────────────────────────────────────

export interface GenerationStats {
    total: number;
    completed: number;
    failed: number;
    skipped: number;
}

/**
 * Final result of a complete generation session — returned after ALL files
 * in a MigrationPlan have been processed.
 */
export interface GenerationSessionResult {
    /** Unique session identifier (matches jobId in the orchestration layer) */
    sessionId: string;
    /** Root output directory where all Dart files were written */
    outputDir: string;
    /** Per-file results in original plan order */
    fileResults: FileConversionResult[];
    /** High-level stats */
    stats: GenerationStats;
    /** Whether the session ended without any file failures */
    success: boolean;
    /** List of files that failed (convenience view) */
    failedFiles: string[];
    /** Total wall-clock duration for the full session */
    totalDurationMs: number;
    /** ISO timestamp */
    completedAt: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Input to the worker
// ─────────────────────────────────────────────────────────────────────────────

export interface StartGenerationInput {
    /** The full migration plan from Stage 2 */
    migrationPlan: MigrationPlan;
    /**
     * Map of reactFile path → raw source code.
     * Must include every file listed in migrationPlan.files.
     */
    fileSources: Record<string, string>;
    /** Unique session ID (used to namespace the output directory) */
    sessionId: string;
    /** Base directory to write generated files into (default: ./output) */
    outputBaseDir?: string;
}
