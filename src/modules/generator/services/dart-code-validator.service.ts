import { Injectable, Logger } from '@nestjs/common';

/**
 * Validates and sanitises raw Dart output from the Flutter Generator AI.
 *
 * Unlike the MigrationPlanValidator (which validates JSON), this validates
 * free-form Dart source code, so we use heuristics rather than strict parsing.
 */
@Injectable()
export class DartCodeValidator {
    private readonly logger = new Logger(DartCodeValidator.name);

    // Keywords every valid Dart UI file must contain
    private readonly WIDGET_KEYWORDS = ['class', 'extends'];
    // Keywords that should appear in non-trivial files
    private readonly UI_KEYWORDS = ['Widget', 'build', 'BuildContext', 'return'];
    // Dart import pattern
    private readonly IMPORT_PATTERN = /^import\s+['"][^'"]+['"]/m;

    /**
     * Sanitise then validate the AI output.
     * Throws if the code is unrecoverable.
     * Returns clean Dart source code on success.
     */
    sanitizeAndValidate(raw: string, context: ValidationContext): string {
        const sanitized = this.sanitize(raw);

        if (!sanitized || sanitized.trim().length < 20) {
            throw new Error(
                `AI returned empty or trivially short code for "${context.reactFile}"`,
            );
        }

        const issues = this.checkHeuristics(sanitized, context);

        if (issues.fatal.length > 0) {
            throw new Error(
                `Dart code validation failed for "${context.reactFile}": ${issues.fatal.join('; ')}`,
            );
        }

        if (issues.warnings.length > 0) {
            this.logger.warn(
                `Dart code warnings for "${context.reactFile}": ${issues.warnings.join('; ')}`,
            );
        }

        return sanitized;
    }

    /**
     * Light sanitise only — used for non-UI files (store, utility, hook)
     * where strict widget heuristics don't apply.
     */
    sanitize(raw: string): string {
        return raw
            .replace(/^```dart\s*/im, '')  // strip opening dart fence
            .replace(/^```\s*/im, '')       // strip generic opening fence
            .replace(/```\s*$/im, '')       // strip closing fence
            .trim();
    }

    // ── Private ────────────────────────────────────────────────────────────────

    private checkHeuristics(
        code: string,
        ctx: ValidationContext,
    ): { fatal: string[]; warnings: string[] } {
        const fatal: string[] = [];
        const warnings: string[] = [];
        const isUIFile = ctx.widgetType !== 'none';

        // 1. Must contain class declaration
        if (!code.includes('class ')) {
            fatal.push('No "class" declaration found');
        }

        // 2. Must have the expected class name
        if (ctx.dartClassName && !code.includes(ctx.dartClassName)) {
            warnings.push(`Expected class "${ctx.dartClassName}" not found`);
        }

        // 3. UI files must have Widget keywords
        if (isUIFile) {
            for (const kw of this.UI_KEYWORDS) {
                if (!code.includes(kw)) {
                    warnings.push(`Missing expected keyword: "${kw}"`);
                }
            }

            // 4. Must import flutter/material.dart for UI files
            if (
                !code.includes("import 'package:flutter/material.dart'") &&
                !code.includes('import "package:flutter/material.dart"')
            ) {
                // Not fatal — could be a cupertino or custom widget
                warnings.push("Missing 'package:flutter/material.dart' import");
            }
        }

        // 5. Sanity-check for common AI mistakes: HTML tag leakage
        const htmlTagPattern = /<\/(div|span|button|input|p|h[1-6]|img)>/i;
        if (htmlTagPattern.test(code)) {
            fatal.push('HTML tags detected in output — AI failed to convert JSX');
        }

        // 6. No bare JavaScript syntax
        if (/\bconsole\.log\b/.test(code) || /\bvar\s+\w/.test(code)) {
            warnings.push('Possible JavaScript syntax in output');
        }

        // 7. Must not be a duplicate of the prompt itself
        if (code.includes('REACT SOURCE CODE:') || code.includes('### OUTPUT')) {
            fatal.push('Output appears to contain the prompt — AI returned the input');
        }

        return { fatal, warnings };
    }
}

export interface ValidationContext {
    reactFile: string;
    dartClassName: string;
    widgetType: string;
}
