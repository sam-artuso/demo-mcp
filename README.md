# Timezone MCP Server

A dual-interface timezone server supporting both **MCP (Model Context Protocol)** for LLM discovery and **REST API** for direct HTTP access. Get available regions, cities, and current time in any timezone with ISO 8601 formatted timestamps.

## Features

- **🤖 MCP Protocol Support** - LLMs can auto-discover and use timezone tools via JSON-RPC
- **🌐 REST API** - Traditional HTTP endpoints with Swagger/OpenAPI documentation
- **⏰ Timezone Operations** - Get regions, cities, and current time in any timezone
- **📅 ISO 8601 Timestamps** - Local datetime with offset, UTC datetime, and timezone offset
- **🧪 100% Test Coverage** - Comprehensive unit and e2e tests (Vitest)
- **🔧 NestJS & TypeScript** - Modern, type-safe development
- **📚 Dual Documentation** - Swagger UI for humans, MCP schema for LLMs
- **🎨 Code Quality** - ESLint, Prettier, and automated formatting

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm 8+

### Installation

```bash
pnpm install
```

### Running the Server

This project provides **two interfaces** that can run independently:

#### Option 1: MCP Server (for LLM clients like Claude Desktop)

```bash
# Development mode with hot reload
pnpm mcp:dev

# Production mode
pnpm build
pnpm mcp:start
```

The MCP server communicates via stdio using JSON-RPC protocol. LLMs can auto-discover the 3 available tools:
- `get_regions` - Get all timezone regions
- `get_cities` - Get cities in a region
- `get_timezone_info` - Get current time in a timezone

#### Option 2: REST API Server (for HTTP clients)

```bash
# Development mode with hot reload
pnpm dev

# Production mode
pnpm build
pnpm start:prod

# Open Swagger UI in browser
pnpm swagger
```

The REST API will start on [http://localhost:3000](http://localhost:3000)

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

## MCP Protocol Integration

### What is MCP?

[Model Context Protocol (MCP)](https://modelcontextprotocol.io) is a standardized protocol that allows LLMs to discover and use tools automatically. Instead of manually telling an LLM about your API endpoints, MCP-enabled clients like Claude Desktop can:

1. **Auto-discover** available tools via `tools/list`
2. **Inspect schemas** to understand input parameters
3. **Execute tools** via JSON-RPC `tools/call` requests

### Setting Up with Claude Desktop

1. Build the project:
   ```bash
   pnpm install
   pnpm build
   ```

2. Add to your Claude Desktop MCP configuration (`~/Library/Application Support/Claude/claude_desktop_config.json` on macOS):
   ```json
   {
     "mcpServers": {
       "timezone": {
         "command": "node",
         "args": ["/absolute/path/to/demo-mcp/dist/src/mcp-main.js"]
       }
     }
   }
   ```

3. Restart Claude Desktop

4. Claude can now auto-discover and use the timezone tools!

### Available MCP Tools

| Tool | Parameters | Description |
|------|------------|-------------|
| `get_regions` | None | Get list of all timezone regions |
| `get_cities` | `region: string` | Get cities in a specific region |
| `get_timezone_info` | `region: string`<br/>`city: string` | Get current time with ISO 8601 formats |

### Architecture

```
┌─────────────────────────────────────────┐
│         Timezone MCP Server             │
├─────────────────────────────────────────┤
│                                         │
│  REST API (Port 3000)    MCP (stdio)    │
│       ↓                       ↓         │
│  ┌──────────┐          ┌──────────┐     │
│  │  NestJS  │          │   MCP    │     │
│  │   HTTP   │          │  Server  │     │
│  └────┬─────┘          └────┬─────┘     │
│       │                     │           │
│       └──────────┬──────────┘           │
│                  ↓                      │
│         TimezoneService                 │
│     (Shared Business Logic)             │
└─────────────────────────────────────────┘
```

Both interfaces use the same `TimezoneService`, ensuring consistent behavior.

## Testing

```bash
# Run all tests (includes MCP e2e tests)
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run tests with coverage (100% coverage)
pnpm test:cov

# Run tests with UI
pnpm test:ui

# Run e2e tests only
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

## Scripts Reference

### Server Scripts
- `pnpm dev` - Start REST API server in development mode
- `pnpm start` - Start REST API server
- `pnpm start:prod` - Start REST API server in production mode
- `pnpm mcp:dev` - Start MCP server in development mode with hot reload
- `pnpm mcp:start` - Start MCP server in production mode
- `pnpm swagger` - Open Swagger UI in default browser

### Build & Test
- `pnpm build` - Build the project (compiles TypeScript to dist/)
- `pnpm test` - Run all tests (84 tests including MCP e2e)
- `pnpm test:watch` - Run tests in watch mode
- `pnpm test:cov` - Run tests with coverage report (100% coverage)
- `pnpm test:ui` - Run tests with Vitest UI
- `pnpm test:e2e` - Run end-to-end tests only

### Code Quality
- `pnpm lint` - Lint code with ESLint
- `pnpm lint:fix` - Fix linting issues automatically
- `pnpm format` - Format code with Prettier
- `pnpm format:check` - Check if code is properly formatted
