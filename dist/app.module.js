"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const conversion_module_1 = require("./modules/conversion/conversion.module");
const ai_module_1 = require("./modules/ai/ai.module");
const analysis_module_1 = require("./modules/analysis/analysis.module");
const planning_module_1 = require("./modules/planning/planning.module");
const generator_module_1 = require("./modules/generator/generator.module");
const orchestration_module_1 = require("./modules/orchestration/orchestration.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            ai_module_1.AiModule,
            conversion_module_1.ConversionModule,
            analysis_module_1.AnalysisModule,
            planning_module_1.PlanningModule,
            generator_module_1.GeneratorModule,
            orchestration_module_1.OrchestratorModule,
        ],
        controllers: [],
        providers: [],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map