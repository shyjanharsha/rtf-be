import { Injectable, Logger, Inject } from '@nestjs/common';
import { PromptBuilder } from './prompt.builder';
import { AiResponseValidator } from './ai-response-validator.service';
import { HttpAiClientService } from './http-ai-client.service';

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
        // @Inject(OPENAI_CLIENT) private readonly openai: any,
        private readonly httpClient: HttpAiClientService,
        private readonly promptBuilder: PromptBuilder,
        private readonly validator: AiResponseValidator,
    ) { }

    // ── Public API ─────────────────────────────────────────────────────────

    async analyze(prompt: string): Promise<string> {
        return this.httpClient.analyze(prompt);
    }

    async plan(prompt: string): Promise<string> {
        return this.httpClient.plan(prompt);
    }

    async generate(prompt: string): Promise<string> {
        return this.httpClient.generate(prompt);
    }

    /** Legacy: convert a single React snippet to Flutter. */
    async convertReactToFlutter(reactCode: string): Promise<string> {
        // Commented out per request to remove OpenAI/PromptBuilder usage
        /*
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
        */
        this.logger.warn('convertReactToFlutter is now a stub. Use the new generation pipeline.');
        return this.httpClient.generate(reactCode);
    }

    /**
     * Generic OpenAI call (Deprecated).
     * Now forwards to the appropriate internal endpoint where possible.
     */
    async callOpenAI(prompt: string, options: OpenAICallOptions = {}): Promise<string> {
        /*
        return this.callWithRetry(
            () => this.executeOpenAI(prompt, options),
            (raw) => raw, // caller validates the response
        );
        */
        this.logger.warn('callOpenAI is deprecated. Forwards to internal engine /generate.');
        return this.httpClient.generate(prompt);
    }

    // ── Private helpers ────────────────────────────────────────────────────

    /*
    private async executeOpenAI(
        prompt: string,
        options: OpenAICallOptions,
    ): Promise<string> {
        ...
    }
    */

    /*
    private async callWithRetry<T>(
        fn: () => Promise<string>,
        validate: (raw: string) => T,
        attempt = 1,
    ): Promise<T> {
        ...
    }
    */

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

