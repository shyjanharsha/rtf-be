import { Type } from 'class-transformer';
import {
    IsString,
    IsNotEmpty,
    IsObject,
    ValidateNested,
    IsOptional,
    IsArray,
    IsNumber,
    IsEnum,
} from 'class-validator';

class FileMigrationPlanDto {
    @IsNumber() order: number;
    @IsString() role: string;
    @IsString() reactFile: string;
    @IsString() flutterFile: string;
    @IsString() dartClassName: string;
    @IsString() widgetType: string;
    @IsString() stateStrategy: string;
    @IsArray() dependencies: string[];
    @IsOptional() @IsString() notes?: string;
}

class MigrationPlanDto {
    @IsString() @IsNotEmpty() flutterPackageName: string;
    @IsString() flutterStateStrategy: string;
    @IsString() reactRouterLibrary: string;
    @IsArray() flutterRoutes: any[];
    @IsArray() pubspecDependencies: any[];
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => FileMigrationPlanDto)
    files: FileMigrationPlanDto[];
    @IsNumber() totalFiles: number;
    @IsOptional() @IsString() generatedBy?: string;
    @IsOptional() @IsString() plannedAt?: string;
}

/**
 * Input DTO for POST /generator/start
 */
export class StartGenerationDto {
    /** The Stage-2 MigrationPlan */
    @ValidateNested()
    @Type(() => MigrationPlanDto)
    migrationPlan: MigrationPlanDto;

    /**
     * Map of reactFile path → raw source code.
     * Key: the exact reactFile value from migrationPlan.files[n].reactFile
     */
    @IsObject()
    fileSources: Record<string, string>;

    /** Optional session ID override; server generates one if omitted */
    @IsOptional()
    @IsString()
    sessionId?: string;

    /** Optional base directory for output (default: ./output) */
    @IsOptional()
    @IsString()
    outputBaseDir?: string;
}
