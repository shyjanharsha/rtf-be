export declare enum ConversionStatus {
    PENDING = "pending",
    PROCESSING = "processing",
    COMPLETED = "completed",
    FAILED = "failed"
}
export declare class ConversionResponseDto {
    jobId: string;
    projectName: string;
    status: ConversionStatus;
    downloadUrl?: string;
    error?: string;
    createdAt: Date;
}
