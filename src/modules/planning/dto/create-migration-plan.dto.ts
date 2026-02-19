import { Type } from 'class-transformer';
import {
    IsString,
    IsNotEmpty,
    IsArray,
    ValidateNested,
    IsOptional,
    IsEnum,
    IsObject,
} from 'class-validator';
import { StateManagementStrategy } from '../../analysis/interfaces/analysis.interfaces';

// ── Nested DTOs mirroring the ProjectAnalysis shape ─────────────────────────

class ImportRecordDto {
    @IsString() source: string;
    @IsArray() specifiers: string[];
    @IsOptional() @IsString() defaultSpecifier: string | null;
    @IsOptional() @IsString() namespaceSpecifier: string | null;
    @IsString() isLocal: boolean;
}

class ComponentRecordDto {
    @IsString() name: string;
    @IsString() declarationType: string;
    @IsArray() hooksUsed: string[];
}

class FileAnalysisDto {
    @IsString() path: string;
    @IsArray() @ValidateNested({ each: true }) @Type(() => ImportRecordDto) imports: ImportRecordDto[];
    @IsArray() @ValidateNested({ each: true }) @Type(() => ComponentRecordDto) components: ComponentRecordDto[];
    @IsArray() localDependencies: string[];
}

class RoutingAnalysisDto {
    @IsString() library: string;
    @IsArray() routes: any[];
    @IsArray() configFiles: string[];
}

class StateAnalysisDto {
    @IsString() strategy: string;
    @IsArray() libraries: string[];
    @IsArray() storeFiles: string[];
}

class ComponentGraphDto {
    @IsObject() nodes: Record<string, any>;
    @IsOptional() @IsString() rootComponent: string | null;
    @IsString() totalComponents: number;
}

/**
 * DTO for POST /planning
 *
 * Accepts the ProjectAnalysis JSON produced by Stage 1.
 * Optionally accepts a hint for the Flutter package name.
 */
export class CreateMigrationPlanDto {
    /** Root entry file path as identified by Stage 1 */
    @IsString()
    @IsNotEmpty()
    rootFile: string;

    /** All per-file analyses from Stage 1 */
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => FileAnalysisDto)
    fileAnalyses: FileAnalysisDto[];

    /** Routing information from Stage 1 */
    @ValidateNested()
    @Type(() => RoutingAnalysisDto)
    routing: RoutingAnalysisDto;

    /** State management information from Stage 1 */
    @ValidateNested()
    @Type(() => StateAnalysisDto)
    state: StateAnalysisDto;

    /** Component dependency graph from Stage 1 */
    @ValidateNested()
    @Type(() => ComponentGraphDto)
    componentGraph: ComponentGraphDto;

    /** Optional Flutter package name override (defaults to snake_case of project folder) */
    @IsOptional()
    @IsString()
    flutterPackageName?: string;
}
