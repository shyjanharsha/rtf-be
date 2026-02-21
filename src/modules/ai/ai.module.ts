import { Module, Global } from '@nestjs/common';
import { AiService, OPENAI_CLIENT } from './services/ai.service';
import { PromptBuilder } from './services/prompt.builder';
import { AiResponseValidator } from './services/ai-response-validator.service';
import { HttpAiClientService } from './services/http-ai-client.service';

@Global()
@Module({
    providers: [
        /*
        {
            provide: OPENAI_CLIENT,
            useFactory: () => {
                // Here you would normally initialize the OpenAI SDK
                // return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
                return { chat: { completions: { create: () => ({}) } } }; // Mocked
            },
        },
        */
        AiService,
        HttpAiClientService,
        PromptBuilder,
        AiResponseValidator,
    ],
    exports: [AiService, PromptBuilder, HttpAiClientService],
})
export class AiModule { }
