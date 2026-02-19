import { ProjectAnalysis } from '../../analysis/interfaces/analysis.interfaces';
export declare class PromptBuilder {
    buildConversionPrompt(reactCode: string): string;
    buildRefactorPrompt(dartCode: string): string;
    buildMigrationPlanPrompt(analysis: ProjectAnalysis, flutterPackageName: string): string;
    private compactAnalysis;
    private toPascalCase;
    buildFlutterGeneratorPrompt(ctx: FlutterGeneratorContext): string;
    private buildRoleInstructions;
    private buildStateInstructions;
    private buildDependencyContext;
}
export interface FlutterGeneratorContext {
    reactFile: string;
    flutterFile: string;
    dartClassName: string;
    widgetType: string;
    stateStrategy: string;
    role: string;
    flutterPackageName: string;
    notes: string;
    reactSourceCode: string;
    dependencyDartCodes: Record<string, string>;
}
