import { IsString, IsNotEmpty, IsOptional, IsEnum } from 'class-validator';

export enum TargetFramework {
    FLUTTER = 'flutter',
}

export class CreateConversionDto {
    @IsString()
    @IsNotEmpty()
    projectName: string;

    @IsString()
    @IsNotEmpty()
    sourceCode: string; // Base64 encoded zip or raw code string

    @IsEnum(TargetFramework)
    @IsOptional()
    target?: TargetFramework = TargetFramework.FLUTTER;
}
