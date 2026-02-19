import { GeneratorWorkerService } from '../services/generator-worker.service';
import { StorageService } from '../services/storage.service';
import { StartGenerationDto } from '../dto/start-generation.dto';
import { GenerationSessionResult } from '../interfaces/generator.interfaces';
export declare class GeneratorController {
    private readonly worker;
    private readonly storage;
    private readonly logger;
    constructor(worker: GeneratorWorkerService, storage: StorageService);
    start(dto: StartGenerationDto): Promise<GenerationSessionResult>;
    listSessionFiles(sessionId: string): {
        sessionId: string;
        files: string[];
    };
}
