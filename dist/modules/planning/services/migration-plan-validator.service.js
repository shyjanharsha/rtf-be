"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var MigrationPlanValidator_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.MigrationPlanValidator = void 0;
const common_1 = require("@nestjs/common");
let MigrationPlanValidator = MigrationPlanValidator_1 = class MigrationPlanValidator {
    constructor() {
        this.logger = new common_1.Logger(MigrationPlanValidator_1.name);
    }
    parseAndValidate(rawAiResponse) {
        const cleaned = this.stripMarkdown(rawAiResponse);
        let parsed;
        try {
            parsed = JSON.parse(cleaned);
        }
        catch (err) {
            this.logger.error(`AI returned non-JSON: ${cleaned.slice(0, 300)}`);
            throw new Error(`Migration Planner AI returned invalid JSON: ${err.message}`);
        }
        this.validateTopLevel(parsed);
        this.validateFiles(parsed.files);
        const repaired = this.repair(parsed);
        this.logger.log(`Migration plan validated: ${repaired.files.length} files, strategy=${repaired.flutterStateStrategy}`);
        return repaired;
    }
    stripMarkdown(raw) {
        return raw
            .replace(/^```(?:json)?\s*/im, '')
            .replace(/```\s*$/im, '')
            .trim();
    }
    validateTopLevel(obj) {
        const required = {
            flutterPackageName: 'string',
            flutterStateStrategy: 'string',
            files: 'array',
        };
        for (const [key, expectedType] of Object.entries(required)) {
            if (obj[key] === undefined || obj[key] === null) {
                throw new Error(`Migration plan missing required field: "${key}"`);
            }
            const actualType = Array.isArray(obj[key]) ? 'array' : typeof obj[key];
            if (actualType !== expectedType) {
                throw new Error(`Migration plan field "${key}" must be ${expectedType}, got ${actualType}`);
            }
        }
        if (obj.files.length === 0) {
            throw new Error('Migration plan "files" array is empty');
        }
    }
    validateFiles(files) {
        const requiredFileFields = {
            order: 'number',
            role: 'string',
            reactFile: 'string',
            flutterFile: 'string',
            dartClassName: 'string',
            widgetType: 'string',
            stateStrategy: 'string',
        };
        files.forEach((file, idx) => {
            for (const [key, expectedType] of Object.entries(requiredFileFields)) {
                if (file[key] === undefined || file[key] === null) {
                    throw new Error(`files[${idx}] is missing required field "${key}" (reactFile: ${file.reactFile ?? 'unknown'})`);
                }
                if (typeof file[key] !== expectedType) {
                    throw new Error(`files[${idx}].${key} must be ${expectedType} (reactFile: ${file.reactFile ?? 'unknown'})`);
                }
            }
        });
    }
    repair(plan) {
        plan.flutterPackageName = this.toSnakeCase(plan.flutterPackageName);
        plan.pubspecDependencies = Array.isArray(plan.pubspecDependencies)
            ? plan.pubspecDependencies
            : [];
        plan.flutterRoutes = Array.isArray(plan.flutterRoutes)
            ? plan.flutterRoutes
            : [];
        plan.files = plan.files.map((f) => ({
            ...f,
            dependencies: Array.isArray(f.dependencies) ? f.dependencies : [],
            notes: typeof f.notes === 'string' ? f.notes : '',
        }));
        const rootFile = plan.files.find((f) => f.role === 'root' || f.flutterFile?.includes('main.dart'));
        if (rootFile && rootFile.order !== 0) {
            this.logger.warn(`Root file "${rootFile.reactFile}" had order=${rootFile.order}. Forcing to 0.`);
            rootFile.order = 0;
            plan.files.forEach((f) => {
                if (f !== rootFile && f.order === 0)
                    f.order = 1;
            });
        }
        plan.files.sort((a, b) => a.order - b.order);
        plan.totalFiles = plan.files.length;
        plan.plannedAt = new Date().toISOString();
        plan.generatedBy = plan.generatedBy ?? 'gpt-4o';
        return plan;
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
exports.MigrationPlanValidator = MigrationPlanValidator;
exports.MigrationPlanValidator = MigrationPlanValidator = MigrationPlanValidator_1 = __decorate([
    (0, common_1.Injectable)()
], MigrationPlanValidator);
//# sourceMappingURL=migration-plan-validator.service.js.map