import { Job } from 'bull';
import { ConversionJobData, ConversionJobResult } from '../interfaces/conversion-job.interfaces';
import { ZipService } from '../services/zip.service';
import { UploadService } from '../services/upload.service';
import { JobStatusService } from '../services/job-status.service';
import { ReactAnalyzerService } from '../../analysis/services/react-analyzer.service';
import { MigrationPlannerService } from '../../planning/services/migration-planner.service';
import { GeneratorWorkerService } from '../../generator/services/generator-worker.service';
export declare class ConversionWorker {
    private readonly zipService;
    private readonly uploadService;
    private readonly statusService;
    private readonly analyzer;
    private readonly planner;
    private readonly generator;
    private readonly logger;
    constructor(zipService: ZipService, uploadService: UploadService, statusService: JobStatusService, analyzer: ReactAnalyzerService, planner: MigrationPlannerService, generator: GeneratorWorkerService);
    process(job: Job<ConversionJobData>): Promise<ConversionJobResult>;
}
