import { Type } from 'class-transformer';
import {
    IsArray,
    IsString,
    ValidateNested,
    IsNotEmpty,
    MinLength,
} from 'class-validator';

export class ProjectFileDto {
    @IsString()
    @IsNotEmpty()
    path: string;

    @IsString()
    // content may be empty (e.g. barrel files), so we allow empty strings
    content: string;
}

export class AnalyzeProjectDto {
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => ProjectFileDto)
    files: ProjectFileDto[];

    @IsString()
    @IsNotEmpty()
    @MinLength(1)
    rootFilePath: string;
}
