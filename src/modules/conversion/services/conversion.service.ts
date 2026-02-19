import { Injectable, Logger, InternalServerErrorException } from '@nestjs/common';
import { CreateConversionDto } from '../dto/create-conversion.dto';
import { ConversionResponseDto, ConversionStatus } from '../dto/conversion-response.dto';
import { ReactParserService } from './react-parser.service';
import { FlutterGeneratorService } from './flutter-generator.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class ConversionService {
    private readonly logger = new Logger(ConversionService.name);
    private jobs = new Map<string, ConversionResponseDto>();

    constructor(
        private readonly reactParser: ReactParserService,
        private readonly flutterGenerator: FlutterGeneratorService,
    ) { }

    async createConversion(dto: CreateConversionDto): Promise<ConversionResponseDto> {
        const jobId = uuidv4();
        const job: ConversionResponseDto = {
            jobId,
            projectName: dto.projectName,
            status: ConversionStatus.PENDING,
            createdAt: new Date(),
        };

        this.jobs.set(jobId, job);

        // In a real SaaS, we would push this to BullMQ.
        // Here we trigger the process asynchronously.
        this.processConversion(jobId, dto.sourceCode).catch((err) => {
            this.logger.error(`Async processing failed for job ${jobId}: ${err.message}`);
        });

        return job;
    }

    async getConversionStatus(jobId: string): Promise<ConversionResponseDto> {
        const job = this.jobs.get(jobId);
        if (!job) {
            throw new Error('Job not found');
        }
        return job;
    }

    private async processConversion(jobId: string, sourceCode: string) {
        const job = this.jobs.get(jobId);
        if (!job) return;

        try {
            job.status = ConversionStatus.PROCESSING;

            const parsedData = await this.reactParser.parse(sourceCode);
            const generatedCode = await this.flutterGenerator.generate(parsedData);

            // Simulate saving to S3 and getting a URL
            job.downloadUrl = `https://storage.example.com/conversions/${jobId}.zip`;
            job.status = ConversionStatus.COMPLETED;
        } catch (error) {
            job.status = ConversionStatus.FAILED;
            job.error = error.message;
            this.logger.error(`Job ${jobId} failed: ${error.message}`);
        }
    }
}
