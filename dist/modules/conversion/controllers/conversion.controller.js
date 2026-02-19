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
var ConversionController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConversionController = void 0;
const common_1 = require("@nestjs/common");
const conversion_service_1 = require("../services/conversion.service");
const create_conversion_dto_1 = require("../dto/create-conversion.dto");
let ConversionController = ConversionController_1 = class ConversionController {
    constructor(conversionService) {
        this.conversionService = conversionService;
        this.logger = new common_1.Logger(ConversionController_1.name);
    }
    async create(createConversionDto) {
        this.logger.log(`Received conversion request for project: ${createConversionDto.projectName}`);
        return this.conversionService.createConversion(createConversionDto);
    }
    async getStatus(jobId) {
        this.logger.log(`Fetching status for job: ${jobId}`);
        return this.conversionService.getConversionStatus(jobId);
    }
};
exports.ConversionController = ConversionController;
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_conversion_dto_1.CreateConversionDto]),
    __metadata("design:returntype", Promise)
], ConversionController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(':jobId'),
    __param(0, (0, common_1.Param)('jobId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], ConversionController.prototype, "getStatus", null);
exports.ConversionController = ConversionController = ConversionController_1 = __decorate([
    (0, common_1.Controller)('conversions'),
    __metadata("design:paramtypes", [conversion_service_1.ConversionService])
], ConversionController);
//# sourceMappingURL=conversion.controller.js.map