import { Module } from '@nestjs/common';
import { ConversionController } from './controllers/conversion.controller';
import { ConversionService } from './services/conversion.service';
import { ReactParserService } from './services/react-parser.service';
import { FlutterGeneratorService } from './services/flutter-generator.service';

@Module({
    controllers: [ConversionController],
    providers: [
        ConversionService,
        ReactParserService,
        FlutterGeneratorService,
    ],
    exports: [ConversionService],
})
export class ConversionModule { }
