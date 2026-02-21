import { Injectable, Logger } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import axiosRetry from 'axios-retry';

@Injectable()
export class HttpAiClientService {
    private readonly logger = new Logger(HttpAiClientService.name);
    private readonly client: AxiosInstance;

    constructor() {
        this.client = axios.create({
            baseURL: 'http://localhost:5000',
            timeout: 60000, // 60 seconds
        });

        axiosRetry(this.client, {
            retries: 3,
            retryDelay: axiosRetry.exponentialDelay,
            retryCondition: (error) => {
                return axiosRetry.isNetworkOrIdempotentRequestError(error) || error.response?.status === 429;
            },
            onRetry: (retryCount, error) => {
                this.logger.warn(`Retrying AI request (attempt ${retryCount}): ${error.message}`);
            },
        });
    }

    async analyze(prompt: string): Promise<string> {
        return this.post('/analyze', { prompt });
    }

    async plan(prompt: string): Promise<string> {
        return this.post('/plan', { prompt });
    }

    async generate(prompt: string): Promise<string> {
        return this.post('/generate', { prompt });
    }

    private async post(endpoint: string, data: any): Promise<string> {
        try {
            const response = await this.client.post(endpoint, data);

            // Assume the response body contains the AI response in a 'content' field
            // or is the string itself depending on the internal service implementation.
            // Adjust based on common patterns if not specified.
            const result = response.data.content || response.data;

            if (typeof result !== 'string') {
                return JSON.stringify(result);
            }

            return result;
        } catch (error) {
            this.logger.error(`Failed to call AI service at ${endpoint}: ${error.message}`);
            throw error;
        }
    }
}
