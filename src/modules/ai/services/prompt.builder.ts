import { Injectable } from '@nestjs/common';
import { ProjectAnalysis } from '../../analysis/interfaces/analysis.interfaces';

@Injectable()
export class PromptBuilder {
    // OpenAI Prompt building logic commented out per request.
    // The pipeline now uses the internal AI engine endpoints directly.
    /*
    buildConversionPrompt(reactCode: string): string { ... }
    buildMigrationPlanPrompt(analysis: ProjectAnalysis, flutterPackageName: string): string { ... }
    buildFlutterGeneratorPrompt(ctx: FlutterGeneratorContext): string { ... }
    */
}

export interface FlutterGeneratorContext {
    /** Relative React source file path */
    reactFile: string;
    /** Relative Dart output file path (e.g. lib/pages/home_page.dart) */
    flutterFile: string;
    /** PascalCase class name */
    dartClassName: string;
    /** Widget type from the migration plan */
    widgetType: string;
    /** Per-file state strategy from the migration plan */
    stateStrategy: string;
    /** File role from the migration plan */
    role: string;
    /** Flutter package name */
    flutterPackageName: string;
    /** Migration notes from the planner */
    notes: string;
    /** Raw React/TS source code of the file being converted */
    reactSourceCode: string;
    /** Map of flutterFile → dartCode for files already converted in this session */
    dependencyDartCodes: Record<string, string>;
}


