"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var ReactAnalyzerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReactAnalyzerService = void 0;
const common_1 = require("@nestjs/common");
const ast_analyzer_service_1 = require("./ast-analyzer.service");
const route_extractor_service_1 = require("./route-extractor.service");
const state_detector_service_1 = require("./state-detector.service");
const component_graph_service_1 = require("./component-graph.service");
const ANALYSABLE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs'];
const UNSUPPORTED_IMPORTS = {
    'next/head': 'Next.js <Head> — no direct Flutter equivalent',
    'next/image': 'Next.js <Image> — use Image.network in Flutter',
    'next/link': 'Next.js <Link> — use GoRouter Link in Flutter',
    'react-dom/server': 'SSR (renderToString) — not applicable in Flutter',
    'react-helmet': 'react-helmet — no Flutter equivalent for HTML meta',
    'react-dnd': 'Drag-and-drop — requires manual Flutter implementation',
    '@emotion/styled': 'CSS-in-JS (Emotion) — needs manual style migration',
    'styled-components': 'styled-components — needs manual style migration',
};
let ReactAnalyzerService = ReactAnalyzerService_1 = class ReactAnalyzerService {
    constructor(astAnalyzer, routeExtractor, stateDetector, componentGraph) {
        this.astAnalyzer = astAnalyzer;
        this.routeExtractor = routeExtractor;
        this.stateDetector = stateDetector;
        this.componentGraph = componentGraph;
        this.logger = new common_1.Logger(ReactAnalyzerService_1.name);
    }
    async analyze(input) {
        this.logger.log(`Starting analysis for ${input.files.length} files. Root: ${input.rootFilePath}`);
        const sourceFiles = input.files.filter((f) => ANALYSABLE_EXTENSIONS.some((ext) => f.path.endsWith(ext)));
        this.logger.log(`Analysable source files: ${sourceFiles.length}`);
        const fileAnalyses = sourceFiles.map((f) => this.astAnalyzer.analyzeFile(f.path, f.content));
        const fileSources = new Map(sourceFiles.map((f) => [f.path, f.content]));
        const routing = this.routeExtractor.extract(fileAnalyses, fileSources);
        const state = this.stateDetector.detect(fileAnalyses);
        const componentGraph = this.componentGraph.build(fileAnalyses, routing, input.rootFilePath);
        const unsupportedPatterns = this.detectUnsupportedPatterns(fileAnalyses);
        const result = {
            rootFile: input.rootFilePath,
            fileAnalyses,
            routing,
            state,
            componentGraph,
            unsupportedPatterns,
            totalFiles: sourceFiles.length,
            analyzedAt: new Date().toISOString(),
        };
        this.logger.log(`Analysis complete. Components: ${componentGraph.totalComponents}, ` +
            `Routes: ${routing.routes.length}, ` +
            `State: ${state.strategy}, ` +
            `Unsupported patterns: ${unsupportedPatterns.length}`);
        return result;
    }
    detectUnsupportedPatterns(fileAnalyses) {
        const patterns = [];
        for (const fa of fileAnalyses) {
            for (const imp of fa.imports) {
                const description = UNSUPPORTED_IMPORTS[imp.source];
                if (description) {
                    patterns.push({
                        file: fa.path,
                        pattern: imp.source,
                        description,
                    });
                }
            }
            for (const comp of fa.components) {
                if (comp.declarationType === 'classComponent') {
                    patterns.push({
                        file: fa.path,
                        pattern: `class ${comp.name} extends Component`,
                        description: 'Class component detected — will be converted to StatefulWidget but lifecycle methods need manual review.',
                    });
                }
            }
            if (fa.imports.some((imp) => imp.source.startsWith('react/lazy'))) {
                patterns.push({
                    file: fa.path,
                    pattern: 'React.lazy / Suspense',
                    description: 'Dynamic import (lazy loading) — Flutter uses deferred components, manual implementation needed.',
                });
            }
        }
        const seen = new Set();
        return patterns.filter((p) => {
            const key = `${p.file}:${p.pattern}`;
            if (seen.has(key))
                return false;
            seen.add(key);
            return true;
        });
    }
};
exports.ReactAnalyzerService = ReactAnalyzerService;
exports.ReactAnalyzerService = ReactAnalyzerService = ReactAnalyzerService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [ast_analyzer_service_1.AstAnalyzerService,
        route_extractor_service_1.RouteExtractorService,
        state_detector_service_1.StateDetectorService,
        component_graph_service_1.ComponentGraphService])
], ReactAnalyzerService);
//# sourceMappingURL=react-analyzer.service.js.map