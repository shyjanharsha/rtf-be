import { FileAnalysisResult } from '../interfaces/analysis.interfaces';
export declare class AstAnalyzerService {
    private readonly logger;
    analyzeFile(filePath: string, content: string): FileAnalysisResult;
    private extractImport;
    private extractFunctionComponent;
    private extractArrowComponent;
    private extractClassComponent;
    private collectHooks;
    private collectHooksFromNode;
    private getCallName;
    private bodyContainsJSX;
    private extractPropsParam;
    resolveLocalPath(fromFile: string, importSource: string): string;
    private emptyResult;
}
