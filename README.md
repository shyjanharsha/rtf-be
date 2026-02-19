# React to Flutter Converter Backend

This is a production-ready NestJS project structure for the React-to-Flutter conversion engine.

## Prerequisites

- Node.js (v18 or higher)
- npm (v9 or higher)

## Installation

To install all required dependencies (including NestJS, Babel, and OpenAI), run:

```bash
npm install
```

## Running the Application

To start the server in development mode with hot-reload enabled:

```bash
npm run start:dev
```

The application will be available at `http://localhost:3000`.

## API Endpoints

- **Create Conversion**: `POST /conversions`
  - Body: `create-conversion.dto.ts`
- **Get Status**: `GET /conversions/:jobId`

## Project Structure

- `src/main.ts`: Application entry point.
- `src/app.module.ts`: Root module.
- `src/modules/conversion/`: Handles conversion orchestration, parsing, and generation.
- `src/modules/ai/`: Integration with OpenAI for advanced code translation.
- `nest-cli.json`: NestJS CLI configuration.
- `tsconfig.json`: TypeScript configuration.
- `package.json`: Project dependencies and scripts.
