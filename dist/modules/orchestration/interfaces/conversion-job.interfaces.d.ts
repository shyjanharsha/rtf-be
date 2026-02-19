export type JobStage = 'queued' | 'extracting' | 'analyzing' | 'planning' | 'generating' | 'zipping' | 'completed' | 'failed';
export interface ConversionJobData {
    jobId: string;
    uploadPath: string;
    rootFilePath: string;
    flutterPackageName?: string;
}
export interface ConversionJobProgress {
    stage: JobStage;
    percent: number;
    message: string;
    filesProcessed?: number;
    filesTotal?: number;
}
export interface JobStatusRecord {
    jobId: string;
    stage: JobStage;
    percent: number;
    message: string;
    filesProcessed: number;
    filesTotal: number;
    error: string | null;
    outputZipPath: string | null;
    createdAt: string;
    updatedAt: string;
    completedAt: string | null;
}
export interface ConversionJobResult {
    jobId: string;
    outputZipPath: string;
    totalFiles: number;
    completedFiles: number;
    failedFiles: string[];
    completedAt: string;
}
