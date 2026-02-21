import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class AiResponseValidator {
    private readonly logger = new Logger(AiResponseValidator.name);

    /*
    validateFlutterCode(response: string): boolean {
        if (!response || response.trim().length === 0) {
            this.logger.error('Received empty response from AI.');
            return false;
        }

        // Basic heuristic: check for common Flutter/Dart keywords
        const requiredKeywords = ['import', 'class', 'Widget', 'build', 'return'];
        const missingKeywords = requiredKeywords.filter(keyword => !response.includes(keyword));

        if (missingKeywords.length > 0) {
            this.logger.warn(`AI response might be invalid. Missing keywords: ${missingKeywords.join(', ')}`);
            // We might still allow it if it's partial code, but for a full conversion, it's a red flag.
        }

        return response.includes('class') && response.includes('extends');
    }

    sanitizeResponse(response: string): string {
        // Remove potential markdown code blocks if the LLM ignored the prompt instruction
        return response.replace(/```dart/g, '').replace(/```/g, '').trim();
    }
    */
}
