import { Injectable, Logger } from '@nestjs/common';
import * as parser from '@babel/parser';
import traverse from '@babel/traverse';
import * as t from '@babel/types';

@Injectable()
export class ReactParserService {
    private readonly logger = new Logger(ReactParserService.name);

    async parse(sourceCode: string) {
        this.logger.log('Starting React source parsing...');

        try {
            const ast = parser.parse(sourceCode, {
                sourceType: 'module',
                plugins: ['jsx', 'typescript'],
            });

            const components = [];

            traverse(ast, {
                FunctionDeclaration: (path) => {
                    if (this.isReactComponent(path.node)) {
                        components.push(this.extractComponentDetails(path.node));
                    }
                },
                // Handle Arrow functions and other component patterns
            });

            return {
                ast,
                components,
                metadata: {
                    hasHooks: sourceCode.includes('use'),
                    isTypescript: true, // Simplified for now
                },
            };
        } catch (error) {
            this.logger.error(`Parsing failed: ${error.message}`);
            throw new Error(`Failed to parse React code: ${error.message}`);
        }
    }

    private isReactComponent(node: t.FunctionDeclaration): boolean {
        // Basic heuristic: starts with uppercase letter
        return /^[A-Z]/.test(node.id?.name);
    }

    private extractComponentDetails(node: t.FunctionDeclaration) {
        return {
            name: node.id?.name,
            props: node.params,
            // Further AST extraction details...
        };
    }
}
