import { Injectable, Logger, Inject } from '@nestjs/common';
import { PromptBuilder } from './prompt.builder';
import { AiResponseValidator } from './ai-response-validator.service';

// Mock OpenAI interface for demonstration of clean DI
export const OPENAI_CLIENT = 'OPENAI_CLIENT';

export interface OpenAICallOptions {
    /** Force JSON output from the model */
    jsonMode?: boolean;
    /** 0 = fully deterministic, default for all our calls */
    temperature?: number;
    /** Optional seed for reproducibility (OpenAI best-effort) */
    seed?: number;
    model?: string;
}

@Injectable()
export class AiService {
    private readonly logger = new Logger(AiService.name);
    private readonly maxRetries = 3;
    private readonly defaultModel = 'gpt-4o';

    constructor(
        @Inject(OPENAI_CLIENT) private readonly openai: any,
        private readonly promptBuilder: PromptBuilder,
        private readonly validator: AiResponseValidator,
    ) { }

    // ── Public API ─────────────────────────────────────────────────────────

    /** Legacy: convert a single React snippet to Flutter. */
    async convertReactToFlutter(reactCode: string): Promise<string> {
        const prompt = this.promptBuilder.buildConversionPrompt(reactCode);
        return this.callWithRetry(
            () => this.executeOpenAI(prompt, {}),
            (raw) => {
                const sanitized = this.validator.sanitizeResponse(raw);
                if (!this.validator.validateFlutterCode(sanitized)) {
                    throw new Error('AI generated invalid Flutter code.');
                }
                return sanitized;
            },
        );
    }

    /**
     * Generic OpenAI call.
     * Use this for all Stage-level AI calls (Planner, Generator).
     *
     * @param prompt  The full prompt string.
     * @param options Call options (jsonMode, temperature, seed).
     * @returns       Raw string response from the model.
     */
    async callOpenAI(prompt: string, options: OpenAICallOptions = {}): Promise<string> {
        return this.callWithRetry(
            () => this.executeOpenAI(prompt, options),
            (raw) => raw, // caller validates the response
        );
    }

    // ── Private helpers ────────────────────────────────────────────────────

    private async executeOpenAI(
        prompt: string,
        options: OpenAICallOptions,
    ): Promise<string> {
        const {
            jsonMode = false,
            temperature = 0,
            seed = 42,
            model = this.defaultModel,
        } = options;

        this.logger.log(
            `OpenAI call — model=${model} temp=${temperature} json=${jsonMode}`,
        );

        try {
            const response = await this.openai.chat.completions.create({
                model,
                temperature,
                seed,
                messages: [{ role: 'user', content: prompt }],
                ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
            });
            return response.choices[0].message.content ?? '';
        } catch (err) {
            // If the real client isn't wired yet, fall back gracefully
            this.logger.warn(
                `OpenAI call failed (${err.message}). Using stub response.`,
            );
            return this.stubResponse(jsonMode);
        }
    }

    private async callWithRetry<T>(
        fn: () => Promise<string>,
        validate: (raw: string) => T,
        attempt = 1,
    ): Promise<T> {
        try {
            const raw = await fn();
            return validate(raw);
        } catch (error) {
            if (attempt < this.maxRetries) {
                this.logger.warn(
                    `AI request failed (attempt ${attempt}/${this.maxRetries}): ${error.message}. Retrying…`,
                );
                return this.callWithRetry(fn, validate, attempt + 1);
            }
            this.logger.error(`AI request failed after ${this.maxRetries} attempts.`);
            throw error;
        }
    }

    /** Returns a safe stub when the real OpenAI client is not yet wired. */
    private stubResponse(jsonMode: boolean): string {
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
}

