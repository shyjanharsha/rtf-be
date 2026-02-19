import { JobStage, JobStatusRecord } from '../interfaces/conversion-job.interfaces';
export declare class JobStatusService {
    private readonly logger;
    private readonly store;
    create(jobId: string): JobStatusRecord;
    update(jobId: string, stage: JobStage, percent: number, message: string, extras?: Partial<Pick<JobStatusRecord, 'filesProcessed' | 'filesTotal'>>): void;
    complete(jobId: string, outputZipPath: string): void;
    fail(jobId: string, error: string): void;
    getOrFail(jobId: string): JobStatusRecord;
    exists(jobId: string): boolean;
    evictStale(maxAgeMinutes?: number): number;
}
