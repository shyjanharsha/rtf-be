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
var GeneratorController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeneratorController = void 0;
const common_1 = require("@nestjs/common");
const uuid_1 = require("uuid");
const generator_worker_service_1 = require("../services/generator-worker.service");
const storage_service_1 = require("../services/storage.service");
const start_generation_dto_1 = require("../dto/start-generation.dto");
let GeneratorController = GeneratorController_1 = class GeneratorController {
    constructor(worker, storage) {
        this.worker = worker;
        this.storage = storage;
        this.logger = new common_1.Logger(GeneratorController_1.name);
    }
    async start(dto) {
        const sessionId = dto.sessionId || (0, uuid_1.v4)();
        this.logger.log(`Generator session ${sessionId} — ` +
            `${dto.migrationPlan.files.length} files, ` +
            `package="${dto.migrationPlan.flutterPackageName}"`);
        return this.worker.run({
            migrationPlan: dto.migrationPlan,
            fileSources: dto.fileSources,
            sessionId,
            outputBaseDir: dto.outputBaseDir,
        });
    }
    listSessionFiles(sessionId) {
        const dir = this.storage.sessionOutputDir(sessionId);
        const files = this.storage.listFiles(dir);
        return { sessionId, files };
    }
};
exports.GeneratorController = GeneratorController;
__decorate([
    (0, common_1.Post)('start'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, common_1.UsePipes)(new common_1.ValidationPipe({ transform: true, whitelist: true })),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [start_generation_dto_1.StartGenerationDto]),
    __metadata("design:returntype", Promise)
], GeneratorController.prototype, "start", null);
__decorate([
    (0, common_1.Get)('session/:sessionId/files'),
    __param(0, (0, common_1.Param)('sessionId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Object)
], GeneratorController.prototype, "listSessionFiles", null);
exports.GeneratorController = GeneratorController = GeneratorController_1 = __decorate([
    (0, common_1.Controller)('generator'),
    __metadata("design:paramtypes", [generator_worker_service_1.GeneratorWorkerService,
        storage_service_1.StorageService])
], GeneratorController);
//# sourceMappingURL=generator.controller.js.map