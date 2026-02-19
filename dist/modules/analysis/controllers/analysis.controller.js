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
var AnalysisController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnalysisController = void 0;
const common_1 = require("@nestjs/common");
const react_analyzer_service_1 = require("../services/react-analyzer.service");
const analyze_project_dto_1 = require("../dto/analyze-project.dto");
let AnalysisController = AnalysisController_1 = class AnalysisController {
    constructor(analyzerService) {
        this.analyzerService = analyzerService;
        this.logger = new common_1.Logger(AnalysisController_1.name);
    }
    async analyze(dto) {
        this.logger.log(`Received analysis request: ${dto.files.length} files, root=${dto.rootFilePath}`);
        return this.analyzerService.analyze({
            files: dto.files,
            rootFilePath: dto.rootFilePath,
        });
    }
};
exports.AnalysisController = AnalysisController;
__decorate([
    (0, common_1.Post)(),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, common_1.UsePipes)(new common_1.ValidationPipe({ transform: true, whitelist: true })),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [analyze_project_dto_1.AnalyzeProjectDto]),
    __metadata("design:returntype", Promise)
], AnalysisController.prototype, "analyze", null);
exports.AnalysisController = AnalysisController = AnalysisController_1 = __decorate([
    (0, common_1.Controller)('analysis'),
    __metadata("design:paramtypes", [react_analyzer_service_1.ReactAnalyzerService])
], AnalysisController);
//# sourceMappingURL=analysis.controller.js.map