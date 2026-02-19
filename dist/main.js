"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const app_module_1 = require("./app.module");
const common_1 = require("@nestjs/common");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule, {
        rawBody: true,
    });
    app.enableCors();
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: false,
        transform: true,
    }));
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
//# sourceMappingURL=main.js.map