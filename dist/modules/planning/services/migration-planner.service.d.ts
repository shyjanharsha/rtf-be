import { AiService } from '../../ai/services/ai.service';
import { PromptBuilder } from '../../ai/services/prompt.builder';
import { MigrationPlanValidator } from './migration-plan-validator.service';
import { ProjectAnalysis } from '../../analysis/interfaces/analysis.interfaces';
import { MigrationPlan } from '../interfaces/migration-plan.interfaces';
export declare class MigrationPlannerService {
    private readonly aiService;
    private readonly promptBuilder;
    private readonly validator;
    private readonly logger;
    constructor(aiService: AiService, promptBuilder: PromptBuilder, validator: MigrationPlanValidator);
    plan(analysis: ProjectAnalysis, flutterPackageName?: string): Promise<MigrationPlan>;
    private inferPackageName;
    private deterministicSeed;
    private toSnakeCase;
}
