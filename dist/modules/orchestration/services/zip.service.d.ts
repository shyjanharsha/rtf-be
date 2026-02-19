export declare class ZipService {
    private readonly logger;
    constructor();
    extract(zipPath: string, jobId: string): string;
    readExtractedSourceFiles(extractDir: string): Array<{
        path: string;
        content: string;
    }>;
    detectRootFile(extractDir: string): string | null;
    compress(srcDir: string, jobId: string): string;
    cleanupTmp(jobId: string): void;
    cleanupOutput(jobId: string): void;
    outputZipPath(jobId: string): string;
    private walkDir;
    private isSourceFile;
    private countFiles;
    private removeDir;
}
