import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
    JobStage,
    JobStatusRecord,
} from '../interfaces/conversion-job.interfaces';

/**
 * In-process job status store.
 *
 * Uses an in-memory Map for the MVP. In production this should be backed by
 * Redis HASH (one key per jobId) so status survives process restarts and
 * scales across multiple worker pods.
 *
 * The internal `Map` is the only state here — no external dependencies —
 * so switching to Redis is a simple drop-in replacement of get/set calls.
 */
@Injectable()
export class JobStatusService {
    private readonly logger = new Logger(JobStatusService.name);
    private readonly store = new Map<string, JobStatusRecord>();

    // ── Write operations ───────────────────────────────────────────────────────

    /**
     * Create the initial status record when a job is first queued.
     * Must be called immediately after the job is added to the BullMQ queue.
     */
    create(jobId: string): JobStatusRecord {
        const now = new Date().toISOString();
        const record: JobStatusRecord = {
            jobId,
            stage: 'queued',
            percent: 0,
            message: 'Job queued, waiting for worker',
            filesProcessed: 0,
            filesTotal: 0,
            error: null,
            outputZipPath: null,
            createdAt: now,
            updatedAt: now,
            completedAt: null,
        };
        this.store.set(jobId, record);
        return record;
    }

    /**
     * Advance the job to the next stage with a progress update.
     * Called by the worker at each pipeline step.
     */
    update(
        jobId: string,
        stage: JobStage,
        percent: number,
        message: string,
        extras: Partial<Pick<JobStatusRecord, 'filesProcessed' | 'filesTotal'>> = {},
    ): void {
        const record = this.store.get(jobId);
        if (!record) {
            this.logger.warn(`update() called for unknown jobId: ${jobId}`);
            return;
        }

        record.stage = stage;
        record.percent = percent;
        record.message = message;
        record.updatedAt = new Date().toISOString();

        if (extras.filesProcessed !== undefined) record.filesProcessed = extras.filesProcessed;
        if (extras.filesTotal !== undefined) record.filesTotal = extras.filesTotal;

        this.store.set(jobId, record);
        this.logger.debug(`[${jobId}] ${stage} (${percent}%) — ${message}`);
    }

    /**
     * Mark the job as successfully completed.
     */
    complete(jobId: string, outputZipPath: string): void {
        const record = this.store.get(jobId);
        if (!record) return;

        const now = new Date().toISOString();
        record.stage = 'completed';
        record.percent = 100;
        record.message = 'Flutter project generated successfully';
        record.outputZipPath = outputZipPath;
        record.updatedAt = now;
        record.completedAt = now;
        this.store.set(jobId, record);

        this.logger.log(`[${jobId}] COMPLETED → ${outputZipPath}`);
    }

    /**
     * Mark the job as failed.
     */
    fail(jobId: string, error: string): void {
        const record = this.store.get(jobId);
        if (!record) return;

        const now = new Date().toISOString();
        record.stage = 'failed';
        record.percent = 0;
        record.message = `Job failed: ${error}`;
        record.error = error;
        record.updatedAt = now;
        this.store.set(jobId, record);

        this.logger.error(`[${jobId}] FAILED — ${error}`);
    }

    // ── Read operations ────────────────────────────────────────────────────────

    /**
     * Get the full status record for a job.
     * Throws NotFoundException if the jobId is unknown.
     */
    getOrFail(jobId: string): JobStatusRecord {
        const record = this.store.get(jobId);
        if (!record) {
            throw new NotFoundException(`Job not found: ${jobId}`);
        }
        return { ...record }; // Return a shallow copy to prevent external mutation
    }

    /**
     * Check if a job exists (used by download endpoint to guard streaming).
     */
    exists(jobId: string): boolean {
        return this.store.has(jobId);
    }

    /**
     * Evict old completed/failed jobs from the store (call periodically).
     * Keeps the in-memory map from growing unboundedly.
     *
     * @param maxAgeMinutes Default 60 minutes
     */
    evictStale(maxAgeMinutes = 60): number {
        const now = Date.now();
        const cutoff = maxAgeMinutes * 60 * 1000;
        let evicted = 0;

        for (const [jobId, record] of this.store.entries()) {
            const age = now - new Date(record.updatedAt).getTime();
            const isTerminal = record.stage === 'completed' || record.stage === 'failed';
            if (isTerminal && age > cutoff) {
                this.store.delete(jobId);
                evicted++;
            }
        }

        if (evicted > 0) this.logger.log(`Evicted ${evicted} stale job records`);
        return evicted;
    }
}
