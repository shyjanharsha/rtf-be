declare class FileMigrationPlanDto {
    order: number;
    role: string;
    reactFile: string;
    flutterFile: string;
    dartClassName: string;
    widgetType: string;
    stateStrategy: string;
    dependencies: string[];
    notes?: string;
}
declare class MigrationPlanDto {
    flutterPackageName: string;
    flutterStateStrategy: string;
    reactRouterLibrary: string;
    flutterRoutes: any[];
    pubspecDependencies: any[];
    files: FileMigrationPlanDto[];
    totalFiles: number;
    generatedBy?: string;
    plannedAt?: string;
}
export declare class StartGenerationDto {
    migrationPlan: MigrationPlanDto;
    fileSources: Record<string, string>;
    sessionId?: string;
    outputBaseDir?: string;
}
export {};
