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
var UploadService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.UploadService = void 0;
const common_1 = require("@nestjs/common");
const fs = require("fs");
const path = require("path");
const UPLOADS_DIR = path.resolve('./uploads');
let UploadService = UploadService_1 = class UploadService {
    constructor() {
        this.logger = new common_1.Logger(UploadService_1.name);
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    saveUpload(jobId, buffer) {
        const dest = path.join(UPLOADS_DIR, `${jobId}.zip`);
        fs.writeFileSync(dest, buffer);
        this.logger.log(`Upload saved: ${dest} (${buffer.length} bytes)`);
        return dest;
    }
    cleanupUpload(uploadPath) {
        try {
            if (fs.existsSync(uploadPath)) {
                fs.unlinkSync(uploadPath);
                this.logger.debug(`Upload cleaned up: ${uploadPath}`);
            }
        }
        catch (err) {
            this.logger.warn(`Failed to clean upload: ${uploadPath} — ${err.message}`);
        }
    }
    get uploadsDir() {
        return UPLOADS_DIR;
    }
};
exports.UploadService = UploadService;
exports.UploadService = UploadService = UploadService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], UploadService);
//# sourceMappingURL=upload.service.js.map