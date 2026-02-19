import { AiService } from '../../ai/services/ai.service';
import { PromptBuilder } from '../../ai/services/prompt.builder';
import { StorageService } from './storage.service';
import { DartCodeValidator } from './dart-code-validator.service';
import { StartGenerationInput, GenerationSessionResult } from '../interfaces/generator.interfaces';
export declare class GeneratorWorkerService {
    private readonly aiService;
    private readonly promptBuilder;
    private readonly storage;
    private readonly dartValidator;
    private readonly logger;
    constructor(aiService: AiService, promptBuilder: PromptBuilder, storage: StorageService, dartValidator: DartCodeValidator);
    run(input: StartGenerationInput): Promise<GenerationSessionResult>;
    private processFile;
    private convertFile;
    private makeResult;
    private deterministicSeed;
}
