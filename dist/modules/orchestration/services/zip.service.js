"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var ZipService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ZipService = void 0;
const common_1 = require("@nestjs/common");
const AdmZip = require("adm-zip");
const fs = require("fs");
const path = require("path");
const TMP_DIR = path.resolve('./tmp');
const OUTPUT_DIR = path.resolve('./output');
let ZipService = ZipService_1 = class ZipService {
    constructor() {
        this.logger = new common_1.Logger(ZipService_1.name);
        fs.mkdirSync(TMP_DIR, { recursive: true });
        fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    }
    extract(zipPath, jobId) {
        const destDir = path.join(TMP_DIR, jobId);
        fs.mkdirSync(destDir, { recursive: true });
        this.logger.log(`Extracting ${zipPath} → ${destDir}`);
        const zip = new AdmZip(zipPath);
        zip.extractAllTo(destDir, true);
        const count = this.countFiles(destDir);
        this.logger.log(`Extracted ${count} files to ${destDir}`);
        return destDir;
    }
    readExtractedSourceFiles(extractDir) {
        return this.walkDir(extractDir, extractDir);
    }
    detectRootFile(extractDir) {
        const candidates = [
            'src/index.tsx', 'src/main.tsx', 'src/index.ts',
            'src/App.tsx', 'src/index.jsx', 'src/index.js',
            'index.tsx', 'main.tsx', 'index.ts',
        ];
        const entries = fs.readdirSync(extractDir, { withFileTypes: true });
        const topDirs = entries
            .filter((e) => e.isDirectory())
            .map((e) => e.name);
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
    compress(srcDir, jobId) {
        const outPath = path.join(OUTPUT_DIR, `${jobId}.zip`);
        this.logger.log(`Compressing ${srcDir} → ${outPath}`);
        const zip = new AdmZip();
        zip.addLocalFolder(srcDir);
        zip.writeZip(outPath);
        const sizeMb = (fs.statSync(outPath).size / 1024 / 1024).toFixed(2);
        this.logger.log(`Compressed: ${outPath} (${sizeMb} MB)`);
        return outPath;
    }
    cleanupTmp(jobId) {
        const dir = path.join(TMP_DIR, jobId);
        this.removeDir(dir);
        this.logger.debug(`Tmp dir cleaned: ${dir}`);
    }
    cleanupOutput(jobId) {
        const zipPath = path.join(OUTPUT_DIR, `${jobId}.zip`);
        if (fs.existsSync(zipPath)) {
            fs.unlinkSync(zipPath);
            this.logger.debug(`Output zip cleaned: ${zipPath}`);
        }
    }
    outputZipPath(jobId) {
        return path.join(OUTPUT_DIR, `${jobId}.zip`);
    }
    walkDir(baseDir, currentDir) {
        const result = [];
        const entries = fs.readdirSync(currentDir, { withFileTypes: true });
        for (const entry of entries) {
            const abs = path.join(currentDir, entry.name);
            if (entry.isDirectory()) {
                if (entry.name === 'node_modules' || entry.name.startsWith('.'))
                    continue;
                result.push(...this.walkDir(baseDir, abs));
            }
            else if (this.isSourceFile(entry.name)) {
                const rel = path.relative(baseDir, abs).replace(/\\/g, '/');
                try {
                    const content = fs.readFileSync(abs, 'utf-8');
                    result.push({ path: rel, content });
                }
                catch {
                }
            }
        }
        return result;
    }
    isSourceFile(name) {
        return /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(name);
    }
    countFiles(dir) {
        let count = 0;
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const abs = path.join(dir, entry.name);
            if (entry.isDirectory())
                count += this.countFiles(abs);
            else
                count++;
        }
        return count;
    }
    removeDir(dir) {
        if (fs.existsSync(dir)) {
            fs.rmSync(dir, { recursive: true, force: true });
        }
    }
};
exports.ZipService = ZipService;
exports.ZipService = ZipService = ZipService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], ZipService);
//# sourceMappingURL=zip.service.js.map