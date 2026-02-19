import * as parser from '@babel/parser';
import * as t from '@babel/types';
export declare class ReactParserService {
    private readonly logger;
    parse(sourceCode: string): Promise<{
        ast: parser.ParseResult<t.File>;
        components: any[];
        metadata: {
            hasHooks: boolean;
            isTypescript: boolean;
        };
    }>;
    private isReactComponent;
    private extractComponentDetails;
}
