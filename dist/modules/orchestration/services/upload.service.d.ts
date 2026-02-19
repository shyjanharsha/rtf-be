export declare class UploadService {
    private readonly logger;
    constructor();
    saveUpload(jobId: string, buffer: Buffer): string;
    cleanupUpload(uploadPath: string): void;
    get uploadsDir(): string;
}
