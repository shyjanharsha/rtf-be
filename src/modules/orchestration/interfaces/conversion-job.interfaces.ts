// ─────────────────────────────────────────────────────────────────────────────
// Job lifecycle
// ─────────────────────────────────────────────────────────────────────────────

export type JobStage =
    | 'queued'
    | 'extracting'
    | 'analyzing'
    | 'planning'
    | 'generating'
    | 'zipping'
    | 'completed'
    | 'failed';

// ─────────────────────────────────────────────────────────────────────────────
// BullMQ job payload — stored in Redis by BullMQ
// ─────────────────────────────────────────────────────────────────────────────

export interface ConversionJobData {
    /** Unique job identifier (also used as directory namespace) */
    jobId: string;
    /** Absolute path to the uploaded zip file on disk */
    uploadPath: string;
    /**
     * Relative path of the React entry file inside the zip.
     * e.g. "my-app/src/index.tsx"
     * If omitted, the worker will try to auto-detect it.
     */
    rootFilePath: string;
    /** Optional flutter package name hint from the client */
    flutterPackageName?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Progress reporting — stored in JobStatusService
// ─────────────────────────────────────────────────────────────────────────────

export interface ConversionJobProgress {
    stage: JobStage;
    /** 0–100 overall percent */
    percent: number;
    message: string;
    filesProcessed?: number;
    filesTotal?: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Full job status record (what the /status endpoint returns)
// ─────────────────────────────────────────────────────────────────────────────

export interface JobStatusRecord {
    jobId: string;
    stage: JobStage;
    percent: number;
    message: string;
    filesProcessed: number;
    filesTotal: number;
    /** Set when stage is 'failed' */
    error: string | null;
    /** Set when stage is 'completed' */
    outputZipPath: string | null;
    /** ISO timestamps */
    createdAt: string;
    updatedAt: string;
    completedAt: string | null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Final job result — passed back via BullMQ job return value
// ─────────────────────────────────────────────────────────────────────────────

export interface ConversionJobResult {
    jobId: string;
    outputZipPath: string;
    totalFiles: number;
    completedFiles: number;
    failedFiles: string[];
    completedAt: string;
}
