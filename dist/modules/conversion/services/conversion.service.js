"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var ConversionService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConversionService = void 0;
const common_1 = require("@nestjs/common");
const conversion_response_dto_1 = require("../dto/conversion-response.dto");
const react_parser_service_1 = require("./react-parser.service");
const flutter_generator_service_1 = require("./flutter-generator.service");
const uuid_1 = require("uuid");
let ConversionService = ConversionService_1 = class ConversionService {
    constructor(reactParser, flutterGenerator) {
        this.reactParser = reactParser;
        this.flutterGenerator = flutterGenerator;
        this.logger = new common_1.Logger(ConversionService_1.name);
        this.jobs = new Map();
    }
    async createConversion(dto) {
        const jobId = (0, uuid_1.v4)();
        const job = {
            jobId,
            projectName: dto.projectName,
            status: conversion_response_dto_1.ConversionStatus.PENDING,
            createdAt: new Date(),
        };
        this.jobs.set(jobId, job);
        this.processConversion(jobId, dto.sourceCode).catch((err) => {
            this.logger.error(`Async processing failed for job ${jobId}: ${err.message}`);
        });
        return job;
    }
    async getConversionStatus(jobId) {
        const job = this.jobs.get(jobId);
        if (!job) {
            throw new Error('Job not found');
        }
        return job;
    }
    async processConversion(jobId, sourceCode) {
        const job = this.jobs.get(jobId);
        if (!job)
            return;
        try {
            job.status = conversion_response_dto_1.ConversionStatus.PROCESSING;
            const parsedData = await this.reactParser.parse(sourceCode);
            const generatedCode = await this.flutterGenerator.generate(parsedData);
            job.downloadUrl = `https://storage.example.com/conversions/${jobId}.zip`;
            job.status = conversion_response_dto_1.ConversionStatus.COMPLETED;
        }
        catch (error) {
            job.status = conversion_response_dto_1.ConversionStatus.FAILED;
            job.error = error.message;
            this.logger.error(`Job ${jobId} failed: ${error.message}`);
        }
    }
};
exports.ConversionService = ConversionService;
exports.ConversionService = ConversionService = ConversionService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [react_parser_service_1.ReactParserService,
        flutter_generator_service_1.FlutterGeneratorService])
], ConversionService);
//# sourceMappingURL=conversion.service.js.map