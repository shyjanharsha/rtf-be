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
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateMigrationPlanDto = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class ImportRecordDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ImportRecordDto.prototype, "source", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], ImportRecordDto.prototype, "specifiers", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ImportRecordDto.prototype, "defaultSpecifier", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ImportRecordDto.prototype, "namespaceSpecifier", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", Boolean)
], ImportRecordDto.prototype, "isLocal", void 0);
class ComponentRecordDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ComponentRecordDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ComponentRecordDto.prototype, "declarationType", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], ComponentRecordDto.prototype, "hooksUsed", void 0);
class FileAnalysisDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], FileAnalysisDto.prototype, "path", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => ImportRecordDto),
    __metadata("design:type", Array)
], FileAnalysisDto.prototype, "imports", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => ComponentRecordDto),
    __metadata("design:type", Array)
], FileAnalysisDto.prototype, "components", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], FileAnalysisDto.prototype, "localDependencies", void 0);
class RoutingAnalysisDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RoutingAnalysisDto.prototype, "library", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], RoutingAnalysisDto.prototype, "routes", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], RoutingAnalysisDto.prototype, "configFiles", void 0);
class StateAnalysisDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], StateAnalysisDto.prototype, "strategy", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], StateAnalysisDto.prototype, "libraries", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], StateAnalysisDto.prototype, "storeFiles", void 0);
class ComponentGraphDto {
}
__decorate([
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], ComponentGraphDto.prototype, "nodes", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ComponentGraphDto.prototype, "rootComponent", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", Number)
], ComponentGraphDto.prototype, "totalComponents", void 0);
class CreateMigrationPlanDto {
}
exports.CreateMigrationPlanDto = CreateMigrationPlanDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateMigrationPlanDto.prototype, "rootFile", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => FileAnalysisDto),
    __metadata("design:type", Array)
], CreateMigrationPlanDto.prototype, "fileAnalyses", void 0);
__decorate([
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => RoutingAnalysisDto),
    __metadata("design:type", RoutingAnalysisDto)
], CreateMigrationPlanDto.prototype, "routing", void 0);
__decorate([
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => StateAnalysisDto),
    __metadata("design:type", StateAnalysisDto)
], CreateMigrationPlanDto.prototype, "state", void 0);
__decorate([
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => ComponentGraphDto),
    __metadata("design:type", ComponentGraphDto)
], CreateMigrationPlanDto.prototype, "componentGraph", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateMigrationPlanDto.prototype, "flutterPackageName", void 0);
//# sourceMappingURL=create-migration-plan.dto.js.map