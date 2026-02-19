import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
    const app = await NestFactory.create(AppModule, {
        // Allow up to 50MB raw body for multipart zip uploads
        rawBody: true,
    });

    // Enable CORS for frontend communication
    app.enableCors();

    // Global validation pipe — applies to all DTOs
    app.useGlobalPipes(new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: false, // Allow extra fields in multipart form data
        transform: true,
    }));

    // Configure body parser limits for large uploads
    const expressApp = app.getHttpAdapter().getInstance();
    expressApp.set('json limit', '50mb');

    const port = process.env.PORT ?? 3000;
    const redisHost = process.env.REDIS_HOST ?? 'localhost';
    const redisPort = process.env.REDIS_PORT ?? '6379';

    await app.listen(port);
    console.log(`✅ Application running on: ${await app.getUrl()}`);
    console.log(`📦 BullMQ connected to Redis at ${redisHost}:${redisPort}`);
    console.log(`📁 Uploads directory: ./uploads`);
    console.log(`📁 Output directory:  ./output`);
    console.log(`📁 Tmp directory:     ./tmp`);
}
bootstrap();

