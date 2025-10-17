# NestJS TypeScript Starter

A modern, production-ready NestJS starter project with TypeScript, Vitest, ESLint, and Prettier.

## Features

- **NestJS** - Progressive Node.js framework
- **TypeScript** - Type-safe development
- **Vitest** - Fast unit testing with modern features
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
```

The application will start on [http://localhost:3000](http://localhost:3000)

### Available Endpoints

- `GET /` - Hello World
- `GET /health` - Health check endpoint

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
│   │   ├── app.controller.ts
│   │   ├── app.controller.spec.ts
│   │   ├── app.service.ts
│   │   ├── app.service.spec.ts
│   │   └── app.module.ts
│   └── main.ts
├── test/
│   └── app.e2e.spec.ts
├── dist/                  # Build output
├── tsconfig.json          # TypeScript configuration
├── vitest.config.ts       # Vitest configuration
├── eslint.config.mjs      # ESLint configuration
├── .prettierrc            # Prettier configuration
└── package.json
```

## Scripts Reference

- `pnpm dev` - Start development server with hot reload
- `pnpm build` - Build the project
- `pnpm start` - Start the built application
- `pnpm start:prod` - Start production server
- `pnpm test` - Run tests once
- `pnpm test:watch` - Run tests in watch mode
- `pnpm test:cov` - Run tests with coverage report
- `pnpm test:ui` - Run tests with Vitest UI
- `pnpm lint` - Lint code
- `pnpm lint:fix` - Fix linting issues automatically
- `pnpm format` - Format code with Prettier
- `pnpm format:check` - Check if code is formatted

## License

ISC
