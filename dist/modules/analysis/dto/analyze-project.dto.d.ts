export declare class ProjectFileDto {
    path: string;
    content: string;
}
export declare class AnalyzeProjectDto {
    files: ProjectFileDto[];
    rootFilePath: string;
}
