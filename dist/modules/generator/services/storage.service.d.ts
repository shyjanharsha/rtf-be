export declare class StorageService {
    private readonly logger;
    ensureDir(dirPath: string): void;
    writeDartFile(sessionId: string, flutterFile: string, content: string, baseDir?: string): string;
    readSourceFile(absolutePath: string): string | null;
    sessionOutputDir(sessionId: string, baseDir?: string): string;
    cleanupSession(sessionId: string, baseDir?: string): void;
    listFiles(dir: string): string[];
    private walkDir;
}
