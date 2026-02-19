"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiModule = void 0;
const common_1 = require("@nestjs/common");
const ai_service_1 = require("./services/ai.service");
const prompt_builder_1 = require("./services/prompt.builder");
const ai_response_validator_service_1 = require("./services/ai-response-validator.service");
let AiModule = class AiModule {
};
exports.AiModule = AiModule;
exports.AiModule = AiModule = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({
        providers: [
            {
                provide: ai_service_1.OPENAI_CLIENT,
                useFactory: () => {
                    return { chat: { completions: { create: () => ({}) } } };
                },
            },
            ai_service_1.AiService,
            prompt_builder_1.PromptBuilder,
            ai_response_validator_service_1.AiResponseValidator,
        ],
        exports: [ai_service_1.AiService, prompt_builder_1.PromptBuilder],
    })
], AiModule);
//# sourceMappingURL=ai.module.js.map