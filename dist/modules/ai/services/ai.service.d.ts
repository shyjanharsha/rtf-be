import { PromptBuilder } from './prompt.builder';
import { AiResponseValidator } from './ai-response-validator.service';
export declare const OPENAI_CLIENT = "OPENAI_CLIENT";
export interface OpenAICallOptions {
    jsonMode?: boolean;
    temperature?: number;
    seed?: number;
    model?: string;
}
export declare class AiService {
    private readonly openai;
    private readonly promptBuilder;
    private readonly validator;
    private readonly logger;
    private readonly maxRetries;
    private readonly defaultModel;
    constructor(openai: any, promptBuilder: PromptBuilder, validator: AiResponseValidator);
    convertReactToFlutter(reactCode: string): Promise<string>;
    callOpenAI(prompt: string, options?: OpenAICallOptions): Promise<string>;
    private executeOpenAI;
    private callWithRetry;
    private stubResponse;
}
