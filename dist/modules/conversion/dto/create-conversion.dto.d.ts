export declare enum TargetFramework {
    FLUTTER = "flutter"
}
export declare class CreateConversionDto {
    projectName: string;
    sourceCode: string;
    target?: TargetFramework;
}
