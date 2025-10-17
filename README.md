# Timezone MCP Server

A NestJS-based MCP (Model Context Protocol) server for timezone operations that LLMs like ChatGPT or Claude can call. Provides REST API endpoints to get available regions, cities, and current time in any timezone with ISO 8601 formatted timestamps.

## Features

- **NestJS** - Progressive Node.js framework
- **TypeScript** - Type-safe development
- **Swagger/OpenAPI** - Interactive API documentation
- **Timezone Operations** - Get regions, cities, and current time in any timezone
- **ISO 8601 Timestamps** - Local datetime with offset, UTC datetime, and timezone offset
- **Vitest** - Fast unit testing with 100% code coverage
- **ESLint** - Code quality and consistency
- **Prettier** - Automated code formatting
- **pnpm** - Fast, disk space efficient package manager

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm 8+

### Installation

```bash
pnpm install
```

### Development

```bash
# Run in development mode with hot reload
pnpm dev

# Build the project
pnpm build

# Run production build
pnpm start:prod

# Open Swagger UI in browser
pnpm swagger
```

The application will start on [http://localhost:3000](http://localhost:3000)

### API Documentation

Interactive Swagger/OpenAPI documentation is available at [http://localhost:3000/api](http://localhost:3000/api)

### Available Endpoints

**Health:**
- `GET /health` - Health check endpoint
  ```json
  {
    "status": "ok",
    "timestamp": "2025-10-17T18:30:45.123Z"
  }
  ```

**Timezone API:**
- `GET /timezones/regions` - Get all available timezone regions
  ```json
  {
    "regions": ["Africa", "America", "Antarctica", "Asia", "Atlantic", "Australia", "Europe", "Indian", "Pacific"],
    "count": 15
  }
  ```

- `GET /timezones/regions/:region/cities` - Get all cities in a specific region
  ```json
  {
    "region": "America",
    "cities": ["New_York", "Los_Angeles", "Chicago", "Denver", "Phoenix"],
    "count": 150
  }
  ```

- `GET /timezones/:region/:city` - Get current time in a specific timezone
  ```json
  {
    "timezone": "America/New_York",
    "datetime_local": "2025-10-17T13:47:23-04:00",
    "datetime_utc": "2025-10-17T17:47:23.345Z",
    "timezone_offset": "-04:00",
    "timestamp": 1760723243345
  }
  ```

## Testing

```bash
# Run tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run tests with coverage
pnpm test:cov

# Run tests with UI
pnpm test:ui

# Run e2e tests
pnpm test:e2e
```

## Code Quality

```bash
# Lint code
pnpm lint

# Fix lint issues
pnpm lint:fix

# Format code
pnpm format

# Check formatting
pnpm format:check
```

## Project Structure

```
.
├── src/
│   ├── app/
│   │   ├── dto/
│   │   │   ├── health-response.dto.ts
│   │   │   └── health-response.dto.spec.ts
│   │   ├── app.controller.ts
│   │   ├── app.controller.spec.ts
│   │   ├── app.service.ts
│   │   ├── app.service.spec.ts
│   │   └── app.module.ts
│   ├── timezone/
│   │   ├── dto/
│   │   │   ├── regions-response.dto.ts
│   │   │   ├── regions-response.dto.spec.ts
│   │   │   ├── cities-response.dto.ts
│   │   │   ├── cities-response.dto.spec.ts
│   │   │   ├── timezone-response.dto.ts
│   │   │   └── timezone-response.dto.spec.ts
│   │   ├── timezone.controller.ts
│   │   ├── timezone.controller.spec.ts
│   │   ├── timezone.service.ts
│   │   ├── timezone.service.spec.ts
│   │   └── timezone.module.ts
│   └── main.ts
├── test/
│   ├── app.e2e.spec.ts
│   ├── timezone.e2e.spec.ts
│   └── swagger.e2e.spec.ts
├── dist/                  # Build output
├── nest-cli.json          # NestJS CLI configuration
├── tsconfig.json          # TypeScript configuration
├── vitest.config.mts      # Vitest configuration
├── eslint.config.mjs      # ESLint configuration
├── .prettierrc            # Prettier configuration
└── package.json
```

## Scripts Reference

- `pnpm dev` - Start development server with hot reload
- `pnpm build` - Build the project
- `pnpm start` - Start the built application
- `pnpm start:prod` - Start production server
- `pnpm swagger` - Open Swagger UI in default browser
- `pnpm test` - Run tests once
- `pnpm test:watch` - Run tests in watch mode
- `pnpm test:cov` - Run tests with coverage report (100% coverage)
- `pnpm test:ui` - Run tests with Vitest UI
- `pnpm lint` - Lint code
- `pnpm lint:fix` - Fix linting issues automatically
- `pnpm format` - Format code with Prettier
- `pnpm format:check` - Check if code is formatted

## License

ISC
