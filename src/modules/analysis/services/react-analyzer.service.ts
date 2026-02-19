import { Injectable, Logger } from '@nestjs/common';
import * as t from '@babel/types';
import {
    AnalyzeProjectInput,
    ProjectAnalysis,
    UnsupportedPattern,
    FileAnalysisResult,
} from '../interfaces/analysis.interfaces';
import { AstAnalyzerService } from './ast-analyzer.service';
import { RouteExtractorService } from './route-extractor.service';
import { StateDetectorService } from './state-detector.service';
import { ComponentGraphService } from './component-graph.service';

/** Source file extensions we will analyse. */
const ANALYSABLE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs'];

/** Imports that signal patterns we cannot automatically convert. */
const UNSUPPORTED_IMPORTS: Record<string, string> = {
    'next/head': 'Next.js <Head> — no direct Flutter equivalent',
    'next/image': 'Next.js <Image> — use Image.network in Flutter',
    'next/link': 'Next.js <Link> — use GoRouter Link in Flutter',
    'react-dom/server': 'SSR (renderToString) — not applicable in Flutter',
    'react-helmet': 'react-helmet — no Flutter equivalent for HTML meta',
    'react-dnd': 'Drag-and-drop — requires manual Flutter implementation',
    '@emotion/styled': 'CSS-in-JS (Emotion) — needs manual style migration',
    'styled-components': 'styled-components — needs manual style migration',
};

@Injectable()
export class ReactAnalyzerService {
    private readonly logger = new Logger(ReactAnalyzerService.name);

    constructor(
        private readonly astAnalyzer: AstAnalyzerService,
        private readonly routeExtractor: RouteExtractorService,
        private readonly stateDetector: StateDetectorService,
        private readonly componentGraph: ComponentGraphService,
    ) { }

    /**
     * Main entry point.
     * Accepts all project files and the root file path, returns a
     * `ProjectAnalysis` — the full structured JSON output of Stage 1.
     */
    async analyze(input: AnalyzeProjectInput): Promise<ProjectAnalysis> {
        this.logger.log(
            `Starting analysis for ${input.files.length} files. Root: ${input.rootFilePath}`,
        );

        // ── 1. Filter to analysable source files ─────────────────────────────
        const sourceFiles = input.files.filter((f) =>
            ANALYSABLE_EXTENSIONS.some((ext) => f.path.endsWith(ext)),
        );

        this.logger.log(`Analysable source files: ${sourceFiles.length}`);

        // ── 2. Per-file AST analysis ──────────────────────────────────────────
        const fileAnalyses: FileAnalysisResult[] = sourceFiles.map((f) =>
            this.astAnalyzer.analyzeFile(f.path, f.content),
        );

        // ── 3. Build a path→source map for route extraction ───────────────────
        const fileSources = new Map<string, string>(
            sourceFiles.map((f) => [f.path, f.content]),
        );

        // ── 4. Routing analysis ───────────────────────────────────────────────
        const routing = this.routeExtractor.extract(fileAnalyses, fileSources);

        // ── 5. State analysis ─────────────────────────────────────────────────
        const state = this.stateDetector.detect(fileAnalyses);

        // ── 6. Component graph ────────────────────────────────────────────────
        const componentGraph = this.componentGraph.build(
            fileAnalyses,
            routing,
            input.rootFilePath,
        );

        // ── 7. Unsupported pattern detection ──────────────────────────────────
        const unsupportedPatterns = this.detectUnsupportedPatterns(fileAnalyses);

        const result: ProjectAnalysis = {
            rootFile: input.rootFilePath,
            fileAnalyses,
            routing,
            state,
            componentGraph,
            unsupportedPatterns,
            totalFiles: sourceFiles.length,
            analyzedAt: new Date().toISOString(),
        };

        this.logger.log(
            `Analysis complete. Components: ${componentGraph.totalComponents}, ` +
            `Routes: ${routing.routes.length}, ` +
            `State: ${state.strategy}, ` +
            `Unsupported patterns: ${unsupportedPatterns.length}`,
        );

        return result;
    }

    // ── Private helpers ────────────────────────────────────────────────────────

    private detectUnsupportedPatterns(
        fileAnalyses: FileAnalysisResult[],
    ): UnsupportedPattern[] {
        const patterns: UnsupportedPattern[] = [];

        for (const fa of fileAnalyses) {
            // Check known unsupported imports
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

            // Flag class components (harder to convert)
            for (const comp of fa.components) {
                if (comp.declarationType === 'classComponent') {
                    patterns.push({
                        file: fa.path,
                        pattern: `class ${comp.name} extends Component`,
                        description:
                            'Class component detected — will be converted to StatefulWidget but lifecycle methods need manual review.',
                    });
                }
            }

            // Flag dynamic imports (code splitting)
            if (fa.imports.some((imp) => imp.source.startsWith('react/lazy'))) {
                patterns.push({
                    file: fa.path,
                    pattern: 'React.lazy / Suspense',
                    description:
                        'Dynamic import (lazy loading) — Flutter uses deferred components, manual implementation needed.',
                });
            }
        }

        // Deduplicate by file+pattern
        const seen = new Set<string>();
        return patterns.filter((p) => {
            const key = `${p.file}:${p.pattern}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    }
}
