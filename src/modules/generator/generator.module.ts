import { Module } from '@nestjs/common';
import { GeneratorController } from './controllers/generator.controller';
import { GeneratorWorkerService } from './services/generator-worker.service';
import { StorageService } from './services/storage.service';
import { DartCodeValidator } from './services/dart-code-validator.service';

// AiModule is @Global() so AiService + PromptBuilder are injected automatically.

@Module({
    controllers: [GeneratorController],
    providers: [GeneratorWorkerService, StorageService, DartCodeValidator],
    exports: [GeneratorWorkerService, StorageService],
})
export class GeneratorModule { }
