"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrchestratorModule = void 0;
const common_1 = require("@nestjs/common");
const bull_1 = require("@nestjs/bull");
const conversion_queue_1 = require("./queues/conversion.queue");
const convert_controller_1 = require("./controllers/convert.controller");
const conversion_worker_1 = require("./workers/conversion.worker");
const upload_service_1 = require("./services/upload.service");
const zip_service_1 = require("./services/zip.service");
const job_status_service_1 = require("./services/job-status.service");
const analysis_module_1 = require("../analysis/analysis.module");
const planning_module_1 = require("../planning/planning.module");
const generator_module_1 = require("../generator/generator.module");
let OrchestratorModule = class OrchestratorModule {
};
exports.OrchestratorModule = OrchestratorModule;
exports.OrchestratorModule = OrchestratorModule = __decorate([
    (0, common_1.Module)({
        imports: [
            bull_1.BullModule.registerQueue({
                name: conversion_queue_1.CONVERSION_QUEUE,
                redis: {
                    host: process.env.REDIS_HOST ?? 'localhost',
                    port: parseInt(process.env.REDIS_PORT ?? '6379', 10),
                },
                defaultJobOptions: {
                    attempts: 3,
                    backoff: {
                        type: 'exponential',
                        delay: 5000,
                    },
                    removeOnComplete: false,
                    removeOnFail: false,
                },
            }),
            analysis_module_1.AnalysisModule,
            planning_module_1.PlanningModule,
            generator_module_1.GeneratorModule,
        ],
        controllers: [convert_controller_1.ConvertController],
        providers: [
            conversion_worker_1.ConversionWorker,
            upload_service_1.UploadService,
            zip_service_1.ZipService,
            job_status_service_1.JobStatusService,
        ],
        exports: [job_status_service_1.JobStatusService],
    })
], OrchestratorModule);
//# sourceMappingURL=orchestration.module.js.map