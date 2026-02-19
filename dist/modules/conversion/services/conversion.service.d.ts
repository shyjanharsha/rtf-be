import { CreateConversionDto } from '../dto/create-conversion.dto';
import { ConversionResponseDto } from '../dto/conversion-response.dto';
import { ReactParserService } from './react-parser.service';
import { FlutterGeneratorService } from './flutter-generator.service';
export declare class ConversionService {
    private readonly reactParser;
    private readonly flutterGenerator;
    private readonly logger;
    private jobs;
    constructor(reactParser: ReactParserService, flutterGenerator: FlutterGeneratorService);
    createConversion(dto: CreateConversionDto): Promise<ConversionResponseDto>;
    getConversionStatus(jobId: string): Promise<ConversionResponseDto>;
    private processConversion;
}
