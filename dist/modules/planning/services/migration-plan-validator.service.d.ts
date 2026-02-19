import { MigrationPlan } from '../interfaces/migration-plan.interfaces';
export declare class MigrationPlanValidator {
    private readonly logger;
    parseAndValidate(rawAiResponse: string): MigrationPlan;
    private stripMarkdown;
    private validateTopLevel;
    private validateFiles;
    private repair;
    private toSnakeCase;
}
