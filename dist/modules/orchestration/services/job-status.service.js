"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var JobStatusService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.JobStatusService = void 0;
const common_1 = require("@nestjs/common");
let JobStatusService = JobStatusService_1 = class JobStatusService {
    constructor() {
        this.logger = new common_1.Logger(JobStatusService_1.name);
        this.store = new Map();
    }
    create(jobId) {
        const now = new Date().toISOString();
        const record = {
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
    update(jobId, stage, percent, message, extras = {}) {
        const record = this.store.get(jobId);
        if (!record) {
            this.logger.warn(`update() called for unknown jobId: ${jobId}`);
            return;
        }
        record.stage = stage;
        record.percent = percent;
        record.message = message;
        record.updatedAt = new Date().toISOString();
        if (extras.filesProcessed !== undefined)
            record.filesProcessed = extras.filesProcessed;
        if (extras.filesTotal !== undefined)
            record.filesTotal = extras.filesTotal;
        this.store.set(jobId, record);
        this.logger.debug(`[${jobId}] ${stage} (${percent}%) — ${message}`);
    }
    complete(jobId, outputZipPath) {
        const record = this.store.get(jobId);
        if (!record)
            return;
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
    fail(jobId, error) {
        const record = this.store.get(jobId);
        if (!record)
            return;
        const now = new Date().toISOString();
        record.stage = 'failed';
        record.percent = 0;
        record.message = `Job failed: ${error}`;
        record.error = error;
        record.updatedAt = now;
        this.store.set(jobId, record);
        this.logger.error(`[${jobId}] FAILED — ${error}`);
    }
    getOrFail(jobId) {
        const record = this.store.get(jobId);
        if (!record) {
            throw new common_1.NotFoundException(`Job not found: ${jobId}`);
        }
        return { ...record };
    }
    exists(jobId) {
        return this.store.has(jobId);
    }
    evictStale(maxAgeMinutes = 60) {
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
        if (evicted > 0)
            this.logger.log(`Evicted ${evicted} stale job records`);
        return evicted;
    }
};
exports.JobStatusService = JobStatusService;
exports.JobStatusService = JobStatusService = JobStatusService_1 = __decorate([
    (0, common_1.Injectable)()
], JobStatusService);
//# sourceMappingURL=job-status.service.js.map