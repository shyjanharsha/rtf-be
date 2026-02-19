export declare class DartCodeValidator {
    private readonly logger;
    private readonly WIDGET_KEYWORDS;
    private readonly UI_KEYWORDS;
    private readonly IMPORT_PATTERN;
    sanitizeAndValidate(raw: string, context: ValidationContext): string;
    sanitize(raw: string): string;
    private checkHeuristics;
}
export interface ValidationContext {
    reactFile: string;
    dartClassName: string;
    widgetType: string;
}
