"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConversionModule = void 0;
const common_1 = require("@nestjs/common");
const conversion_controller_1 = require("./controllers/conversion.controller");
const conversion_service_1 = require("./services/conversion.service");
const react_parser_service_1 = require("./services/react-parser.service");
const flutter_generator_service_1 = require("./services/flutter-generator.service");
let ConversionModule = class ConversionModule {
};
exports.ConversionModule = ConversionModule;
exports.ConversionModule = ConversionModule = __decorate([
    (0, common_1.Module)({
        controllers: [conversion_controller_1.ConversionController],
        providers: [
            conversion_service_1.ConversionService,
            react_parser_service_1.ReactParserService,
            flutter_generator_service_1.FlutterGeneratorService,
        ],
        exports: [conversion_service_1.ConversionService],
    })
], ConversionModule);
//# sourceMappingURL=conversion.module.js.map