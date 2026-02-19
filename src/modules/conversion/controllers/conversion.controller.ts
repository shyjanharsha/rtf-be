import { Controller, Post, Body, Get, Param, Logger } from '@nestjs/common';
import { ConversionService } from '../services/conversion.service';
import { CreateConversionDto } from '../dto/create-conversion.dto';
import { ConversionResponseDto } from '../dto/conversion-response.dto';

@Controller('conversions')
export class ConversionController {
    private readonly logger = new Logger(ConversionController.name);

    constructor(private readonly conversionService: ConversionService) { }

    @Post()
    async create(@Body() createConversionDto: CreateConversionDto): Promise<ConversionResponseDto> {
        this.logger.log(`Received conversion request for project: ${createConversionDto.projectName}`);
        return this.conversionService.createConversion(createConversionDto);
    }

    @Get(':jobId')
    async getStatus(@Param('jobId') jobId: string): Promise<ConversionResponseDto> {
        this.logger.log(`Fetching status for job: ${jobId}`);
        return this.conversionService.getConversionStatus(jobId);
    }
}
