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
var AiService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiService = exports.OPENAI_CLIENT = void 0;
const common_1 = require("@nestjs/common");
const prompt_builder_1 = require("./prompt.builder");
const ai_response_validator_service_1 = require("./ai-response-validator.service");
exports.OPENAI_CLIENT = 'OPENAI_CLIENT';
let AiService = AiService_1 = class AiService {
    constructor(openai, promptBuilder, validator) {
        this.openai = openai;
        this.promptBuilder = promptBuilder;
        this.validator = validator;
        this.logger = new common_1.Logger(AiService_1.name);
        this.maxRetries = 3;
        this.defaultModel = 'gpt-4o';
    }
    async convertReactToFlutter(reactCode) {
        const prompt = this.promptBuilder.buildConversionPrompt(reactCode);
        return this.callWithRetry(() => this.executeOpenAI(prompt, {}), (raw) => {
            const sanitized = this.validator.sanitizeResponse(raw);
            if (!this.validator.validateFlutterCode(sanitized)) {
                throw new Error('AI generated invalid Flutter code.');
            }
            return sanitized;
        });
    }
    async callOpenAI(prompt, options = {}) {
        return this.callWithRetry(() => this.executeOpenAI(prompt, options), (raw) => raw);
    }
    async executeOpenAI(prompt, options) {
        const { jsonMode = false, temperature = 0, seed = 42, model = this.defaultModel, } = options;
        this.logger.log(`OpenAI call — model=${model} temp=${temperature} json=${jsonMode}`);
        try {
            const response = await this.openai.chat.completions.create({
                model,
                temperature,
                seed,
                messages: [{ role: 'user', content: prompt }],
                ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
            });
            return response.choices[0].message.content ?? '';
        }
        catch (err) {
            this.logger.warn(`OpenAI call failed (${err.message}). Using stub response.`);
            return this.stubResponse(jsonMode);
        }
    }
    async callWithRetry(fn, validate, attempt = 1) {
        try {
            const raw = await fn();
            return validate(raw);
        }
        catch (error) {
            if (attempt < this.maxRetries) {
                this.logger.warn(`AI request failed (attempt ${attempt}/${this.maxRetries}): ${error.message}. Retrying…`);
                return this.callWithRetry(fn, validate, attempt + 1);
            }
            this.logger.error(`AI request failed after ${this.maxRetries} attempts.`);
            throw error;
        }
    }
    stubResponse(jsonMode) {
        if (jsonMode) {
            return JSON.stringify({
                flutterPackageName: 'my_app',
                flutterStateStrategy: 'useState-only',
                reactRouterLibrary: 'none',
                flutterRoutes: [],
                pubspecDependencies: [
                    { package: 'flutter', version: 'sdk: flutter', reason: 'core SDK' },
                ],
                files: [
                    {
                        order: 0,
                        role: 'root',
                        reactFile: 'src/index.tsx',
                        flutterFile: 'lib/main.dart',
                        dartClassName: 'MyApp',
                        widgetType: 'MaterialApp',
                        stateStrategy: 'none',
                        dependencies: [],
                        notes: 'Stub response — wire OPENAI_API_KEY to get real output.',
                    },
                ],
            });
        }
        return `import 'package:flutter/material.dart';\n\nclass GeneratedComponent extends StatelessWidget {\n  @override\n  Widget build(BuildContext context) {\n    return Container(child: Text('Converted from React'));\n  }\n}`;
    }
};
exports.AiService = AiService;
exports.AiService = AiService = AiService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(exports.OPENAI_CLIENT)),
    __metadata("design:paramtypes", [Object, prompt_builder_1.PromptBuilder,
        ai_response_validator_service_1.AiResponseValidator])
], AiService);
//# sourceMappingURL=ai.service.js.map