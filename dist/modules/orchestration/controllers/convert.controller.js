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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var ConvertController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConvertController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const multer_1 = require("multer");
const bull_1 = require("@nestjs/bull");
const uuid_1 = require("uuid");
const fs = require("fs");
const conversion_queue_1 = require("../queues/conversion.queue");
const upload_service_1 = require("../services/upload.service");
const job_status_service_1 = require("../services/job-status.service");
const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024;
let ConvertController = ConvertController_1 = class ConvertController {
    constructor(conversionQueue, uploadService, statusService) {
        this.conversionQueue = conversionQueue;
        this.uploadService = uploadService;
        this.statusService = statusService;
        this.logger = new common_1.Logger(ConvertController_1.name);
    }
    async startConversion(file, rootFilePath, flutterPackageName) {
        if (!file) {
            throw new common_1.BadRequestException('Missing file — send a .zip as multipart field "file"');
        }
        const jobId = (0, uuid_1.v4)();
        const uploadPath = this.uploadService.saveUpload(jobId, file.buffer);
        this.statusService.create(jobId);
        const jobData = {
            jobId,
            uploadPath,
            rootFilePath: rootFilePath ?? '',
            flutterPackageName,
        };
        await this.conversionQueue.add(jobData, {
            attempts: 3,
            backoff: { type: 'exponential', delay: 5000 },
            removeOnComplete: false,
            removeOnFail: false,
        });
        this.logger.log(`[${jobId}] Job queued — file: ${file.originalname} (${(file.size / 1024).toFixed(1)} KB)`);
        return {
            jobId,
            message: 'Conversion job queued. Poll /convert/:jobId/status for updates.',
            statusUrl: `/convert/${jobId}/status`,
        };
    }
    async getStatus(jobId) {
        return this.statusService.getOrFail(jobId);
    }
    async download(jobId, res) {
        const status = this.statusService.getOrFail(jobId);
        if (status.stage !== 'completed') {
            throw new common_1.BadRequestException(`Job is not completed yet (current stage: ${status.stage}). ` +
                `Poll /convert/${jobId}/status until stage is "completed".`);
        }
        if (!status.outputZipPath || !fs.existsSync(status.outputZipPath)) {
            throw new common_1.NotFoundException(`Output zip not found for job ${jobId}. It may have been cleaned up.`);
        }
        const filename = `flutter-project-${jobId}.zip`;
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        const stat = fs.statSync(status.outputZipPath);
        res.setHeader('Content-Length', stat.size);
        this.logger.log(`[${jobId}] Streaming ${filename} (${(stat.size / 1024).toFixed(1)} KB)`);
        fs.createReadStream(status.outputZipPath).pipe(res);
    }
};
exports.ConvertController = ConvertController;
__decorate([
    (0, common_1.Post)(),
    (0, common_1.HttpCode)(common_1.HttpStatus.ACCEPTED),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', {
        storage: (0, multer_1.memoryStorage)(),
        limits: { fileSize: MAX_FILE_SIZE_BYTES },
        fileFilter: (_req, file, callback) => {
            if (!file.originalname.toLowerCase().endsWith('.zip')) {
                return callback(new common_1.BadRequestException('Only .zip files are accepted'), false);
            }
            callback(null, true);
        },
    })),
    __param(0, (0, common_1.UploadedFile)()),
    __param(1, (0, common_1.Body)('rootFilePath')),
    __param(2, (0, common_1.Body)('flutterPackageName')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", Promise)
], ConvertController.prototype, "startConversion", null);
__decorate([
    (0, common_1.Get)(':jobId/status'),
    __param(0, (0, common_1.Param)('jobId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], ConvertController.prototype, "getStatus", null);
__decorate([
    (0, common_1.Get)(':jobId/download'),
    __param(0, (0, common_1.Param)('jobId')),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], ConvertController.prototype, "download", null);
exports.ConvertController = ConvertController = ConvertController_1 = __decorate([
    (0, common_1.Controller)('convert'),
    __param(0, (0, bull_1.InjectQueue)(conversion_queue_1.CONVERSION_QUEUE)),
    __metadata("design:paramtypes", [Object, upload_service_1.UploadService,
        job_status_service_1.JobStatusService])
], ConvertController);
//# sourceMappingURL=convert.controller.js.map