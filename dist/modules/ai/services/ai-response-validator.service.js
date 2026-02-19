"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var AiResponseValidator_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiResponseValidator = void 0;
const common_1 = require("@nestjs/common");
let AiResponseValidator = AiResponseValidator_1 = class AiResponseValidator {
    constructor() {
        this.logger = new common_1.Logger(AiResponseValidator_1.name);
    }
    validateFlutterCode(response) {
        if (!response || response.trim().length === 0) {
            this.logger.error('Received empty response from AI.');
            return false;
        }
        const requiredKeywords = ['import', 'class', 'Widget', 'build', 'return'];
        const missingKeywords = requiredKeywords.filter(keyword => !response.includes(keyword));
        if (missingKeywords.length > 0) {
            this.logger.warn(`AI response might be invalid. Missing keywords: ${missingKeywords.join(', ')}`);
        }
        return response.includes('class') && response.includes('extends');
    }
    sanitizeResponse(response) {
        return response.replace(/```dart/g, '').replace(/```/g, '').trim();
    }
};
exports.AiResponseValidator = AiResponseValidator;
exports.AiResponseValidator = AiResponseValidator = AiResponseValidator_1 = __decorate([
    (0, common_1.Injectable)()
], AiResponseValidator);
//# sourceMappingURL=ai-response-validator.service.js.map