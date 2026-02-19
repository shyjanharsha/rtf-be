"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var StorageService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.StorageService = void 0;
const common_1 = require("@nestjs/common");
const fs = require("fs");
const path = require("path");
let StorageService = StorageService_1 = class StorageService {
    constructor() {
        this.logger = new common_1.Logger(StorageService_1.name);
    }
    ensureDir(dirPath) {
        fs.mkdirSync(dirPath, { recursive: true });
    }
    writeDartFile(sessionId, flutterFile, content, baseDir = './output') {
        const outputDir = path.resolve(baseDir, sessionId);
        const absolutePath = path.join(outputDir, flutterFile);
        const fileDir = path.dirname(absolutePath);
        this.ensureDir(fileDir);
        fs.writeFileSync(absolutePath, content, 'utf-8');
        this.logger.debug(`Written: ${absolutePath} (${content.length} chars)`);
        return absolutePath;
    }
    readSourceFile(absolutePath) {
        try {
            return fs.readFileSync(absolutePath, 'utf-8');
        }
        catch {
            return null;
        }
    }
    sessionOutputDir(sessionId, baseDir = './output') {
        return path.resolve(baseDir, sessionId);
    }
    cleanupSession(sessionId, baseDir = './output') {
        const dir = this.sessionOutputDir(sessionId, baseDir);
        if (fs.existsSync(dir)) {
            fs.rmSync(dir, { recursive: true, force: true });
            this.logger.log(`Cleaned up session directory: ${dir}`);
        }
    }
    listFiles(dir) {
        if (!fs.existsSync(dir))
            return [];
        return this.walkDir(dir, dir);
    }
    walkDir(baseDir, current) {
        const entries = fs.readdirSync(current, { withFileTypes: true });
        const results = [];
        for (const entry of entries) {
            const full = path.join(current, entry.name);
            if (entry.isDirectory()) {
                results.push(...this.walkDir(baseDir, full));
            }
            else {
                results.push(path.relative(baseDir, full));
            }
        }
        return results;
    }
};
exports.StorageService = StorageService;
exports.StorageService = StorageService = StorageService_1 = __decorate([
    (0, common_1.Injectable)()
], StorageService);
//# sourceMappingURL=storage.service.js.map