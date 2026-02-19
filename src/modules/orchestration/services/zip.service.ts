import { Injectable, Logger } from '@nestjs/common';
import * as AdmZip from 'adm-zip';
import * as fs from 'fs';
import * as path from 'path';

/** Root directory under which all extracted zips are placed. */
const TMP_DIR = path.resolve('./tmp');

/** Root directory for output Flutter zips. */
const OUTPUT_DIR = path.resolve('./output');

@Injectable()
export class ZipService {
    private readonly logger = new Logger(ZipService.name);

    constructor() {
        fs.mkdirSync(TMP_DIR, { recursive: true });
        fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    }

    // ── Extraction ─────────────────────────────────────────────────────────────

    /**
     * Extracts a zip file to `tmp/<jobId>/`.
     *
     * @returns The absolute path to the extraction directory.
     */
    extract(zipPath: string, jobId: string): string {
        const destDir = path.join(TMP_DIR, jobId);
        fs.mkdirSync(destDir, { recursive: true });

        this.logger.log(`Extracting ${zipPath} → ${destDir}`);
        const zip = new AdmZip(zipPath);
        zip.extractAllTo(destDir, /* overwrite */ true);

        const count = this.countFiles(destDir);
        this.logger.log(`Extracted ${count} files to ${destDir}`);
        return destDir;
    }

    /**
     * After extraction, build a flat map of relative path → content for all
     * JS/TS/TSX/JSX source files (the format Stage 1 expects).
     *
     * @param extractDir  Absolute path returned by `extract()`.
     * @returns           An array of `{ path, content }` objects.
     */
    readExtractedSourceFiles(
        extractDir: string,
    ): Array<{ path: string; content: string }> {
        return this.walkDir(extractDir, extractDir);
    }

    /**
     * Auto-detect the React project root file by scanning for common entry-point names.
     * Priority order: index.tsx > main.tsx > index.ts > App.tsx > index.jsx > index.js
     */
    detectRootFile(extractDir: string): string | null {
        const candidates = [
            'src/index.tsx', 'src/main.tsx', 'src/index.ts',
            'src/App.tsx', 'src/index.jsx', 'src/index.js',
            'index.tsx', 'main.tsx', 'index.ts',
        ];

        // Walk prefixes: the zip may add one top-level directory
        const entries = fs.readdirSync(extractDir, { withFileTypes: true });
        const topDirs = entries
            .filter((e) => e.isDirectory())
            .map((e) => e.name);

        // Build search prefixes: root + each top-level dir
        const prefixes = ['', ...topDirs.map((d) => `${d}/`)];

        for (const prefix of prefixes) {
            for (const candidate of candidates) {
                const abs = path.join(extractDir, prefix, candidate);
                if (fs.existsSync(abs)) {
                    const rel = path.join(prefix, candidate).replace(/\\/g, '/');
                    this.logger.log(`Auto-detected root file: ${rel}`);
                    return rel;
                }
            }
        }

        this.logger.warn('Could not auto-detect root file');
        return null;
    }

    // ── Compression ────────────────────────────────────────────────────────────

    /**
     * Zips an entire directory into `output/<jobId>.zip`.
     *
     * @param srcDir  Absolute path to the directory to compress.
     * @param jobId   Used as the output zip file name.
     * @returns       Absolute path to the created zip file.
     */
    compress(srcDir: string, jobId: string): string {
        const outPath = path.join(OUTPUT_DIR, `${jobId}.zip`);
        this.logger.log(`Compressing ${srcDir} → ${outPath}`);

        const zip = new AdmZip();
        zip.addLocalFolder(srcDir);
        zip.writeZip(outPath);

        const sizeMb = (fs.statSync(outPath).size / 1024 / 1024).toFixed(2);
        this.logger.log(`Compressed: ${outPath} (${sizeMb} MB)`);
        return outPath;
    }

    // ── Cleanup ────────────────────────────────────────────────────────────────

    /** Remove the extracted tmp directory for a job. */
    cleanupTmp(jobId: string): void {
        const dir = path.join(TMP_DIR, jobId);
        this.removeDir(dir);
        this.logger.debug(`Tmp dir cleaned: ${dir}`);
    }

    /** Remove the output zip (e.g. after streaming to client). */
    cleanupOutput(jobId: string): void {
        const zipPath = path.join(OUTPUT_DIR, `${jobId}.zip`);
        if (fs.existsSync(zipPath)) {
            fs.unlinkSync(zipPath);
            this.logger.debug(`Output zip cleaned: ${zipPath}`);
        }
    }

    outputZipPath(jobId: string): string {
        return path.join(OUTPUT_DIR, `${jobId}.zip`);
    }

    // ── Private helpers ────────────────────────────────────────────────────────

    private walkDir(
        baseDir: string,
        currentDir: string,
    ): Array<{ path: string; content: string }> {
        const result: Array<{ path: string; content: string }> = [];
        const entries = fs.readdirSync(currentDir, { withFileTypes: true });

        for (const entry of entries) {
            const abs = path.join(currentDir, entry.name);
            if (entry.isDirectory()) {
                // Skip node_modules and hidden dirs
                if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
                result.push(...this.walkDir(baseDir, abs));
            } else if (this.isSourceFile(entry.name)) {
                const rel = path.relative(baseDir, abs).replace(/\\/g, '/');
                try {
                    const content = fs.readFileSync(abs, 'utf-8');
                    result.push({ path: rel, content });
                } catch {
                    // Skip unreadable files
                }
            }
        }
        return result;
    }

    private isSourceFile(name: string): boolean {
        return /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(name);
    }

    private countFiles(dir: string): number {
        let count = 0;
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const abs = path.join(dir, entry.name);
            if (entry.isDirectory()) count += this.countFiles(abs);
            else count++;
        }
        return count;
    }

    private removeDir(dir: string): void {
        if (fs.existsSync(dir)) {
            fs.rmSync(dir, { recursive: true, force: true });
        }
    }
}
