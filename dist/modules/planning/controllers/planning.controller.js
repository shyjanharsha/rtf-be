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
var PlanningController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlanningController = void 0;
const common_1 = require("@nestjs/common");
const migration_planner_service_1 = require("../services/migration-planner.service");
const create_migration_plan_dto_1 = require("../dto/create-migration-plan.dto");
let PlanningController = PlanningController_1 = class PlanningController {
    constructor(plannerService) {
        this.plannerService = plannerService;
        this.logger = new common_1.Logger(PlanningController_1.name);
    }
    async createPlan(dto) {
        this.logger.log(`Planning request: ${dto.fileAnalyses.length} files, root="${dto.rootFile}"`);
        const analysis = {
            rootFile: dto.rootFile,
            fileAnalyses: dto.fileAnalyses,
            routing: dto.routing,
            state: dto.state,
            componentGraph: dto.componentGraph,
            totalFiles: dto.fileAnalyses.length,
            unsupportedPatterns: [],
            analyzedAt: new Date().toISOString(),
        };
        return this.plannerService.plan(analysis, dto.flutterPackageName);
    }
};
exports.PlanningController = PlanningController;
__decorate([
    (0, common_1.Post)(),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, common_1.UsePipes)(new common_1.ValidationPipe({ transform: true, whitelist: true })),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_migration_plan_dto_1.CreateMigrationPlanDto]),
    __metadata("design:returntype", Promise)
], PlanningController.prototype, "createPlan", null);
exports.PlanningController = PlanningController = PlanningController_1 = __decorate([
    (0, common_1.Controller)('planning'),
    __metadata("design:paramtypes", [migration_planner_service_1.MigrationPlannerService])
], PlanningController);
//# sourceMappingURL=planning.controller.js.map