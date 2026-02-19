"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var ReactParserService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReactParserService = void 0;
const common_1 = require("@nestjs/common");
const parser = require("@babel/parser");
const traverse_1 = require("@babel/traverse");
let ReactParserService = ReactParserService_1 = class ReactParserService {
    constructor() {
        this.logger = new common_1.Logger(ReactParserService_1.name);
    }
    async parse(sourceCode) {
        this.logger.log('Starting React source parsing...');
        try {
            const ast = parser.parse(sourceCode, {
                sourceType: 'module',
                plugins: ['jsx', 'typescript'],
            });
            const components = [];
            (0, traverse_1.default)(ast, {
                FunctionDeclaration: (path) => {
                    if (this.isReactComponent(path.node)) {
                        components.push(this.extractComponentDetails(path.node));
                    }
                },
            });
            return {
                ast,
                components,
                metadata: {
                    hasHooks: sourceCode.includes('use'),
                    isTypescript: true,
                },
            };
        }
        catch (error) {
            this.logger.error(`Parsing failed: ${error.message}`);
            throw new Error(`Failed to parse React code: ${error.message}`);
        }
    }
    isReactComponent(node) {
        return /^[A-Z]/.test(node.id?.name);
    }
    extractComponentDetails(node) {
        return {
            name: node.id?.name,
            props: node.params,
        };
    }
};
exports.ReactParserService = ReactParserService;
exports.ReactParserService = ReactParserService = ReactParserService_1 = __decorate([
    (0, common_1.Injectable)()
], ReactParserService);
//# sourceMappingURL=react-parser.service.js.map