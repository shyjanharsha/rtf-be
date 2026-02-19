import { ConversionService } from '../services/conversion.service';
import { CreateConversionDto } from '../dto/create-conversion.dto';
import { ConversionResponseDto } from '../dto/conversion-response.dto';
export declare class ConversionController {
    private readonly conversionService;
    private readonly logger;
    constructor(conversionService: ConversionService);
    create(createConversionDto: CreateConversionDto): Promise<ConversionResponseDto>;
    getStatus(jobId: string): Promise<ConversionResponseDto>;
}
