import { Response } from 'express';
import { Queue } from 'bull';
import { UploadService } from '../services/upload.service';
import { JobStatusService } from '../services/job-status.service';
import { JobStatusRecord } from '../interfaces/conversion-job.interfaces';
export declare class ConvertController {
    private readonly conversionQueue;
    private readonly uploadService;
    private readonly statusService;
    private readonly logger;
    constructor(conversionQueue: Queue, uploadService: UploadService, statusService: JobStatusService);
    startConversion(file: Express.Multer.File, rootFilePath?: string, flutterPackageName?: string): Promise<{
        jobId: string;
        message: string;
        statusUrl: string;
    }>;
    getStatus(jobId: string): Promise<JobStatusRecord>;
    download(jobId: string, res: Response): Promise<void>;
}
