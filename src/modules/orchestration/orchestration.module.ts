import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';

import { CONVERSION_QUEUE } from './queues/conversion.queue';
import { ConvertController } from './controllers/convert.controller';
import { ConversionWorker } from './workers/conversion.worker';
import { UploadService } from './services/upload.service';
import { ZipService } from './services/zip.service';
import { JobStatusService } from './services/job-status.service';

// Import the Stage 1-3 modules so their services are injectable into the worker
import { AnalysisModule } from '../analysis/analysis.module';
import { PlanningModule } from '../planning/planning.module';
import { GeneratorModule } from '../generator/generator.module';

@Module({
    imports: [
        // Register the BullMQ queue with Redis connection.
        // REDIS_HOST / REDIS_PORT can be set via environment variables.
        BullModule.registerQueue({
            name: CONVERSION_QUEUE,
            redis: {
                host: process.env.REDIS_HOST ?? 'localhost',
                port: parseInt(process.env.REDIS_PORT ?? '6379', 10),
            },
            defaultJobOptions: {
                attempts: 3,
                backoff: {
                    type: 'exponential',
                    delay: 5000,
                },
                removeOnComplete: false,
                removeOnFail: false,
            },
        }),

        // Stage modules — their exported services become injectable in this module
        AnalysisModule,
        PlanningModule,
        GeneratorModule,
    ],
    controllers: [ConvertController],
    providers: [
        ConversionWorker,
        UploadService,
        ZipService,
        JobStatusService,
    ],
    exports: [JobStatusService],
})
export class OrchestratorModule { }
