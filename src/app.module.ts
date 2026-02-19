import { Module } from '@nestjs/common';
import { ConversionModule } from './modules/conversion/conversion.module';
import { AiModule } from './modules/ai/ai.module';
import { AnalysisModule } from './modules/analysis/analysis.module';
import { PlanningModule } from './modules/planning/planning.module';
import { GeneratorModule } from './modules/generator/generator.module';
import { OrchestratorModule } from './modules/orchestration/orchestration.module';

@Module({
    imports: [
        // AI must be first — it's @Global() and provides OPENAI_CLIENT everywhere
        AiModule,
        // Individual stage modules — their endpoints remain independently accessible
        ConversionModule,
        AnalysisModule,
        PlanningModule,
        GeneratorModule,
        // Stage 4: orchestration (imports AnalysisModule, PlanningModule, GeneratorModule internally)
        OrchestratorModule,
    ],
    controllers: [],
    providers: [],
})
export class AppModule { }

