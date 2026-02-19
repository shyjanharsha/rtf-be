import { Module } from '@nestjs/common';
import { PlanningController } from './controllers/planning.controller';
import { MigrationPlannerService } from './services/migration-planner.service';
import { MigrationPlanValidator } from './services/migration-plan-validator.service';

// AiModule is @Global(), so AiService and PromptBuilder are available
// without importing AiModule here.

@Module({
    controllers: [PlanningController],
    providers: [MigrationPlannerService, MigrationPlanValidator],
    exports: [MigrationPlannerService],
})
export class PlanningModule { }
