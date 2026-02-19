"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnalysisModule = void 0;
const common_1 = require("@nestjs/common");
const analysis_controller_1 = require("./controllers/analysis.controller");
const react_analyzer_service_1 = require("./services/react-analyzer.service");
const ast_analyzer_service_1 = require("./services/ast-analyzer.service");
const route_extractor_service_1 = require("./services/route-extractor.service");
const state_detector_service_1 = require("./services/state-detector.service");
const component_graph_service_1 = require("./services/component-graph.service");
let AnalysisModule = class AnalysisModule {
};
exports.AnalysisModule = AnalysisModule;
exports.AnalysisModule = AnalysisModule = __decorate([
    (0, common_1.Module)({
        controllers: [analysis_controller_1.AnalysisController],
        providers: [
            react_analyzer_service_1.ReactAnalyzerService,
            ast_analyzer_service_1.AstAnalyzerService,
            route_extractor_service_1.RouteExtractorService,
            state_detector_service_1.StateDetectorService,
            component_graph_service_1.ComponentGraphService,
        ],
        exports: [react_analyzer_service_1.ReactAnalyzerService],
    })
], AnalysisModule);
//# sourceMappingURL=analysis.module.js.map