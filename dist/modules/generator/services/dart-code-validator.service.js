"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var DartCodeValidator_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DartCodeValidator = void 0;
const common_1 = require("@nestjs/common");
let DartCodeValidator = DartCodeValidator_1 = class DartCodeValidator {
    constructor() {
        this.logger = new common_1.Logger(DartCodeValidator_1.name);
        this.WIDGET_KEYWORDS = ['class', 'extends'];
        this.UI_KEYWORDS = ['Widget', 'build', 'BuildContext', 'return'];
        this.IMPORT_PATTERN = /^import\s+['"][^'"]+['"]/m;
    }
    sanitizeAndValidate(raw, context) {
        const sanitized = this.sanitize(raw);
        if (!sanitized || sanitized.trim().length < 20) {
            throw new Error(`AI returned empty or trivially short code for "${context.reactFile}"`);
        }
        const issues = this.checkHeuristics(sanitized, context);
        if (issues.fatal.length > 0) {
            throw new Error(`Dart code validation failed for "${context.reactFile}": ${issues.fatal.join('; ')}`);
        }
        if (issues.warnings.length > 0) {
            this.logger.warn(`Dart code warnings for "${context.reactFile}": ${issues.warnings.join('; ')}`);
        }
        return sanitized;
    }
    sanitize(raw) {
        return raw
            .replace(/^```dart\s*/im, '')
            .replace(/^```\s*/im, '')
            .replace(/```\s*$/im, '')
            .trim();
    }
    checkHeuristics(code, ctx) {
        const fatal = [];
        const warnings = [];
        const isUIFile = ctx.widgetType !== 'none';
        if (!code.includes('class ')) {
            fatal.push('No "class" declaration found');
        }
        if (ctx.dartClassName && !code.includes(ctx.dartClassName)) {
            warnings.push(`Expected class "${ctx.dartClassName}" not found`);
        }
        if (isUIFile) {
            for (const kw of this.UI_KEYWORDS) {
                if (!code.includes(kw)) {
                    warnings.push(`Missing expected keyword: "${kw}"`);
                }
            }
            if (!code.includes("import 'package:flutter/material.dart'") &&
                !code.includes('import "package:flutter/material.dart"')) {
                warnings.push("Missing 'package:flutter/material.dart' import");
            }
        }
        const htmlTagPattern = /<\/(div|span|button|input|p|h[1-6]|img)>/i;
        if (htmlTagPattern.test(code)) {
            fatal.push('HTML tags detected in output — AI failed to convert JSX');
        }
        if (/\bconsole\.log\b/.test(code) || /\bvar\s+\w/.test(code)) {
            warnings.push('Possible JavaScript syntax in output');
        }
        if (code.includes('REACT SOURCE CODE:') || code.includes('### OUTPUT')) {
            fatal.push('Output appears to contain the prompt — AI returned the input');
        }
        return { fatal, warnings };
    }
};
exports.DartCodeValidator = DartCodeValidator;
exports.DartCodeValidator = DartCodeValidator = DartCodeValidator_1 = __decorate([
    (0, common_1.Injectable)()
], DartCodeValidator);
//# sourceMappingURL=dart-code-validator.service.js.map