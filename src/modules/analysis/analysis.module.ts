import { Module } from '@nestjs/common';
import { AnalysisController } from './controllers/analysis.controller';
import { ReactAnalyzerService } from './services/react-analyzer.service';
import { AstAnalyzerService } from './services/ast-analyzer.service';
import { RouteExtractorService } from './services/route-extractor.service';
import { StateDetectorService } from './services/state-detector.service';
import { ComponentGraphService } from './services/component-graph.service';

@Module({
    controllers: [AnalysisController],
    providers: [
        ReactAnalyzerService,
        AstAnalyzerService,
        RouteExtractorService,
        StateDetectorService,
        ComponentGraphService,
    ],
    exports: [ReactAnalyzerService],
})
export class AnalysisModule { }
