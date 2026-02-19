"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeneratorModule = void 0;
const common_1 = require("@nestjs/common");
const generator_controller_1 = require("./controllers/generator.controller");
const generator_worker_service_1 = require("./services/generator-worker.service");
const storage_service_1 = require("./services/storage.service");
const dart_code_validator_service_1 = require("./services/dart-code-validator.service");
let GeneratorModule = class GeneratorModule {
};
exports.GeneratorModule = GeneratorModule;
exports.GeneratorModule = GeneratorModule = __decorate([
    (0, common_1.Module)({
        controllers: [generator_controller_1.GeneratorController],
        providers: [generator_worker_service_1.GeneratorWorkerService, storage_service_1.StorageService, dart_code_validator_service_1.DartCodeValidator],
        exports: [generator_worker_service_1.GeneratorWorkerService, storage_service_1.StorageService],
    })
], GeneratorModule);
//# sourceMappingURL=generator.module.js.map