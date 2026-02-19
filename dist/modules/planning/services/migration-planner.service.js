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
var MigrationPlannerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.MigrationPlannerService = void 0;
const common_1 = require("@nestjs/common");
const ai_service_1 = require("../../ai/services/ai.service");
const prompt_builder_1 = require("../../ai/services/prompt.builder");
const migration_plan_validator_service_1 = require("./migration-plan-validator.service");
let MigrationPlannerService = MigrationPlannerService_1 = class MigrationPlannerService {
    constructor(aiService, promptBuilder, validator) {
        this.aiService = aiService;
        this.promptBuilder = promptBuilder;
        this.validator = validator;
        this.logger = new common_1.Logger(MigrationPlannerService_1.name);
    }
    async plan(analysis, flutterPackageName) {
        const packageName = flutterPackageName || this.inferPackageName(analysis.rootFile);
        this.logger.log(`Starting migration planning — ${analysis.totalFiles} files, package="${packageName}"`);
        const prompt = this.promptBuilder.buildMigrationPlanPrompt(analysis, packageName);
        this.logger.debug(`Prompt length: ${prompt.length} chars`);
        const seed = this.deterministicSeed(analysis.rootFile);
        const rawResponse = await this.aiService.callOpenAI(prompt, {
            jsonMode: true,
            temperature: 0,
            seed,
            model: 'gpt-4o',
        });
        this.logger.debug(`AI raw response (first 300 chars): ${rawResponse.slice(0, 300)}`);
        const plan = this.validator.parseAndValidate(rawResponse);
        this.logger.log(`Migration plan ready: ${plan.files.length} files, ` +
            `strategy=${plan.flutterStateStrategy}, ` +
            `routes=${plan.flutterRoutes.length}`);
        return plan;
    }
    inferPackageName(rootFile) {
        const parts = rootFile.split('/').filter(Boolean);
        const srcIdx = parts.indexOf('src');
        if (srcIdx > 0) {
            const candidate = parts[srcIdx - 1];
            return this.toSnakeCase(candidate);
        }
        if (parts.length > 1 && parts[0] !== '.' && parts[0] !== '..') {
            return this.toSnakeCase(parts[0]);
        }
        return 'my_app';
    }
    deterministicSeed(str) {
        let hash = 5381;
        for (let i = 0; i < str.length; i++) {
            hash = (hash * 33) ^ str.charCodeAt(i);
        }
        return Math.abs(hash) % 2147483647;
    }
    toSnakeCase(str) {
        return str
            .replace(/([A-Z])/g, '_$1')
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, '_')
            .replace(/^_/, '')
            .replace(/_+/g, '_');
    }
};
exports.MigrationPlannerService = MigrationPlannerService;
exports.MigrationPlannerService = MigrationPlannerService = MigrationPlannerService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [ai_service_1.AiService,
        prompt_builder_1.PromptBuilder,
        migration_plan_validator_service_1.MigrationPlanValidator])
], MigrationPlannerService);
//# sourceMappingURL=migration-planner.service.js.map