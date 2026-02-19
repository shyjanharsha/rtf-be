import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Handles all local-disk I/O for the generator.
 *
 * MVP: writes files to ./output/<sessionId>/
 * Future: swap for S3 or other object store without touching generator logic.
 */
@Injectable()
export class StorageService {
    private readonly logger = new Logger(StorageService.name);

    /**
     * Ensure a directory exists (creates all intermediate directories).
     */
    ensureDir(dirPath: string): void {
        fs.mkdirSync(dirPath, { recursive: true });
    }

    /**
     * Write Dart code to disk.
     *
     * @param sessionId   Used to namespace the output folder.
     * @param flutterFile Relative Dart file path from the MigrationPlan
     *                    (e.g. "lib/pages/home_page.dart").
     * @param content     Raw Dart source code string.
     * @param baseDir     Root output directory (defaults to ./output).
     * @returns           Absolute path to the written file.
     */
    writeDartFile(
        sessionId: string,
        flutterFile: string,
        content: string,
        baseDir = './output',
    ): string {
        const outputDir = path.resolve(baseDir, sessionId);
        const absolutePath = path.join(outputDir, flutterFile);
        const fileDir = path.dirname(absolutePath);

        this.ensureDir(fileDir);
        fs.writeFileSync(absolutePath, content, 'utf-8');

        this.logger.debug(`Written: ${absolutePath} (${content.length} chars)`);
        return absolutePath;
    }

    /**
     * Read the raw source of a React/TS file from the extracted project.
     * Returns null if the file doesn't exist or can't be read.
     */
    readSourceFile(absolutePath: string): string | null {
        try {
            return fs.readFileSync(absolutePath, 'utf-8');
        } catch {
            return null;
        }
    }

    /**
     * Return the absolute path for a session's output directory.
     */
    sessionOutputDir(sessionId: string, baseDir = './output'): string {
        return path.resolve(baseDir, sessionId);
    }

    /**
     * Remove the session output directory (called on cleanup / rollback).
     */
    cleanupSession(sessionId: string, baseDir = './output'): void {
        const dir = this.sessionOutputDir(sessionId, baseDir);
        if (fs.existsSync(dir)) {
            fs.rmSync(dir, { recursive: true, force: true });
            this.logger.log(`Cleaned up session directory: ${dir}`);
        }
    }

    /**
     * List all files under a directory (recursive), returning relative paths.
     */
    listFiles(dir: string): string[] {
        if (!fs.existsSync(dir)) return [];
        return this.walkDir(dir, dir);
    }

    private walkDir(baseDir: string, current: string): string[] {
        const entries = fs.readdirSync(current, { withFileTypes: true });
        const results: string[] = [];
        for (const entry of entries) {
            const full = path.join(current, entry.name);
            if (entry.isDirectory()) {
                results.push(...this.walkDir(baseDir, full));
            } else {
                results.push(path.relative(baseDir, full));
            }
        }
        return results;
    }
}
