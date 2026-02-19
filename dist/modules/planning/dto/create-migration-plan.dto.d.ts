declare class ImportRecordDto {
    source: string;
    specifiers: string[];
    defaultSpecifier: string | null;
    namespaceSpecifier: string | null;
    isLocal: boolean;
}
declare class ComponentRecordDto {
    name: string;
    declarationType: string;
    hooksUsed: string[];
}
declare class FileAnalysisDto {
    path: string;
    imports: ImportRecordDto[];
    components: ComponentRecordDto[];
    localDependencies: string[];
}
declare class RoutingAnalysisDto {
    library: string;
    routes: any[];
    configFiles: string[];
}
declare class StateAnalysisDto {
    strategy: string;
    libraries: string[];
    storeFiles: string[];
}
declare class ComponentGraphDto {
    nodes: Record<string, any>;
    rootComponent: string | null;
    totalComponents: number;
}
export declare class CreateMigrationPlanDto {
    rootFile: string;
    fileAnalyses: FileAnalysisDto[];
    routing: RoutingAnalysisDto;
    state: StateAnalysisDto;
    componentGraph: ComponentGraphDto;
    flutterPackageName?: string;
}
export {};
