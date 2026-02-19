import { StateManagementStrategy, RouterLibrary } from '../../analysis/interfaces/analysis.interfaces';
export type FileRole = 'root' | 'page' | 'component' | 'layout' | 'store' | 'hook' | 'utility' | 'context' | 'type' | 'unknown';
export type FlutterWidgetType = 'MaterialApp' | 'StatelessWidget' | 'StatefulWidget' | 'InheritedWidget' | 'none';
export type FileStateStrategy = 'none' | 'setState' | 'provider' | 'flutter_bloc' | 'riverpod' | 'get_it';
export interface FileMigrationPlan {
    order: number;
    role: FileRole;
    reactFile: string;
    flutterFile: string;
    dartClassName: string;
    widgetType: FlutterWidgetType;
    stateStrategy: FileStateStrategy;
    dependencies: string[];
    notes: string;
}
export interface FlutterRoutePlan {
    path: string;
    name: string;
    widgetClass: string;
    importPath: string;
}
export interface PubspecDependency {
    package: string;
    version: string;
    reason: string;
}
export interface MigrationPlan {
    flutterPackageName: string;
    flutterStateStrategy: StateManagementStrategy;
    reactRouterLibrary: RouterLibrary;
    flutterRoutes: FlutterRoutePlan[];
    pubspecDependencies: PubspecDependency[];
    files: FileMigrationPlan[];
    totalFiles: number;
    generatedBy: string;
    plannedAt: string;
}
