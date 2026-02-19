import {
    Controller,
    Post,
    Get,
    Param,
    Res,
    UseInterceptors,
    UploadedFile,
    Body,
    Logger,
    BadRequestException,
    NotFoundException,
    HttpCode,
    HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { memoryStorage } from 'multer';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { v4 as uuid } from 'uuid';
import * as fs from 'fs';

import { CONVERSION_QUEUE } from '../queues/conversion.queue';
import { UploadService } from '../services/upload.service';
import { JobStatusService } from '../services/job-status.service';
import { ConversionJobData, JobStatusRecord } from '../interfaces/conversion-job.interfaces';

/** Maximum accepted zip file size: 50 MB */
const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024;

@Controller('convert')
export class ConvertController {
    private readonly logger = new Logger(ConvertController.name);

    constructor(
        @InjectQueue(CONVERSION_QUEUE) private readonly conversionQueue: Queue,
        private readonly uploadService: UploadService,
        private readonly statusService: JobStatusService,
    ) { }

    // ── POST /convert ──────────────────────────────────────────────────────────

    /**
     * Accept a React project zip and enqueue a conversion job.
     *
     * Multipart fields:
     *   - file         (required) — the zip file
     *   - rootFilePath (optional) — relative path e.g. "src/index.tsx"
     *   - flutterPackageName (optional) — defaults to auto-inferred
     *
     * Returns immediately with 202 Accepted + jobId.
     * All processing happens asynchronously in the BullMQ worker.
     */
    @Post()
    @HttpCode(HttpStatus.ACCEPTED)
    @UseInterceptors(
        FileInterceptor('file', {
            storage: memoryStorage(),
            limits: { fileSize: MAX_FILE_SIZE_BYTES },
            fileFilter: (_req, file, callback) => {
                if (!file.originalname.toLowerCase().endsWith('.zip')) {
                    return callback(
                        new BadRequestException('Only .zip files are accepted'),
                        false,
                    );
                }
                callback(null, true);
            },
        }),
    )
    async startConversion(
        @UploadedFile() file: Express.Multer.File,
        @Body('rootFilePath') rootFilePath?: string,
        @Body('flutterPackageName') flutterPackageName?: string,
    ): Promise<{ jobId: string; message: string; statusUrl: string }> {
        if (!file) {
            throw new BadRequestException(
                'Missing file — send a .zip as multipart field "file"',
            );
        }

        const jobId = uuid();

        // 1. Persist the zip to disk
        const uploadPath = this.uploadService.saveUpload(jobId, file.buffer);

        // 2. Create the initial status record
        this.statusService.create(jobId);

        // 3. Build the BullMQ job payload
        const jobData: ConversionJobData = {
            jobId,
            uploadPath,
            rootFilePath: rootFilePath ?? '',
            flutterPackageName,
        };

        // 4. Enqueue — the worker does ALL the work, the controller returns now
        await this.conversionQueue.add(jobData, {
            attempts: 3,
            backoff: { type: 'exponential', delay: 5000 },
            removeOnComplete: false, // keep for result retrieval
            removeOnFail: false,
        });

        this.logger.log(
            `[${jobId}] Job queued — file: ${file.originalname} (${(file.size / 1024).toFixed(1)} KB)`,
        );

        return {
            jobId,
            message: 'Conversion job queued. Poll /convert/:jobId/status for updates.',
            statusUrl: `/convert/${jobId}/status`,
        };
    }

    // ── GET /convert/:jobId/status ─────────────────────────────────────────────

    /**
     * Poll the current status of a conversion job.
     * Returns the full JobStatusRecord including stage, percent, and error.
     */
    @Get(':jobId/status')
    async getStatus(@Param('jobId') jobId: string): Promise<JobStatusRecord> {
        return this.statusService.getOrFail(jobId);
    }

    // ── GET /convert/:jobId/download ───────────────────────────────────────────

    /**
     * Stream the generated Flutter project zip to the client.
     * Only available when the job status is 'completed'.
     */
    @Get(':jobId/download')
    async download(
        @Param('jobId') jobId: string,
        @Res() res: Response,
    ): Promise<void> {
        const status = this.statusService.getOrFail(jobId);

        if (status.stage !== 'completed') {
            throw new BadRequestException(
                `Job is not completed yet (current stage: ${status.stage}). ` +
                `Poll /convert/${jobId}/status until stage is "completed".`,
            );
        }

        if (!status.outputZipPath || !fs.existsSync(status.outputZipPath)) {
            throw new NotFoundException(
                `Output zip not found for job ${jobId}. It may have been cleaned up.`,
            );
        }

        const filename = `flutter-project-${jobId}.zip`;
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

        const stat = fs.statSync(status.outputZipPath);
        res.setHeader('Content-Length', stat.size);

        this.logger.log(
            `[${jobId}] Streaming ${filename} (${(stat.size / 1024).toFixed(1)} KB)`,
        );

        fs.createReadStream(status.outputZipPath).pipe(res);
    }
}
