# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **dual-interface timezone server** built with NestJS and TypeScript that supports both:
1. **MCP (Model Context Protocol)** - For LLM clients like Claude Desktop to auto-discover and use timezone tools and prompts
2. **REST API** - Traditional HTTP endpoints with Swagger/OpenAPI documentation

The server provides timezone operations (get regions, cities, current time) with ISO 8601 formatted timestamps. It exposes both **MCP tools** (callable functions) and **MCP prompts** (pre-built conversation starters) to guide LLM interactions.

## Development Commands

### Running the Server

The application has **two distinct runtime modes** controlled by the `MCP_TRANSPORT` environment variable:

1. **HTTP mode** (`MCP_TRANSPORT=http` or default):
   ```bash
   pnpm dev              # Development with hot reload
   pnpm start            # Production
   pnpm start:prod       # Production (compiled)
   ```
   - Starts HTTP server on port 3000
   - Enables REST API with Swagger UI at `/api`
   - Enables MCP endpoint at `/mcp` (Streamable HTTP/SSE transport)
   - Requires OAuth2 authentication (except `/health`)

2. **stdio mode** (`MCP_TRANSPORT=stdio`):
   ```bash
   MCP_TRANSPORT=stdio pnpm start
   ```
   - No HTTP server - pure stdio JSON-RPC communication
   - Disables all logging to keep stdout clean
   - Used by Claude Desktop when configured as subprocess
   - No authentication in this mode

### Testing

```bash
pnpm test                    # Run all tests (unit + e2e)
pnpm test:watch              # Watch mode
pnpm test:cov                # With coverage report
pnpm test:ui                 # Vitest UI
pnpm test:e2e                # Only e2e tests
pnpm typecheck               # TypeScript type checking
```

**Single test file:**
```bash
pnpm vitest src/auth/auth.service.spec.ts
```

**Single test case:**
```bash
pnpm vitest -t "should generate JWT token"
```

### Code Quality

```bash
pnpm lint                    # ESLint check
pnpm lint:fix                # Auto-fix linting issues
pnpm format                  # Format with Prettier
pnpm format:check            # Check formatting
```

### Build & Deployment

```bash
pnpm build                   # Compile TypeScript to dist/
pnpm deploy                  # Deploy to Google Cloud Run (uses scripts/deploy.sh)
pnpm clean                   # Remove node_modules, dist, coverage
```

### MCP Testing Tools

```bash
pnpm mcp-inspector:stdio     # Test MCP stdio transport locally
pnpm mcp-inspector:http      # Test MCP HTTP transport (requires server running on :3000)
pnpm mcp-inspector:http:prod # Test deployed MCP endpoint
```

### Utilities

```bash
pnpm swagger                 # Open Swagger UI in browser
pnpm swagger:prod            # Open deployed Swagger UI
pnpm deps:check              # Check for dependency updates
pnpm deps:update             # Update to latest minor/patch versions
pnpm deps:update:major       # Update including major versions
```

## Architecture

### Multi-Mode Bootstrap

The application uses a **conditional bootstrap strategy** in `src/main.test-helper.ts`:

- **stdio mode**: Creates `ApplicationContext` (no HTTP server, logging disabled)
- **HTTP mode**: Creates full NestJS app with Swagger, guards, HTTP server

The actual entry point (`src/main.ts`) delegates to `bootstrap()` from `main.test-helper.ts` for testability.

### Dual Interface Pattern

```
┌─────────────────────────────────────────────────┐
│         Timezone MCP Server                     │
├─────────────────────────────────────────────────┤
│                                                 │
│   HTTP Mode                    stdio Mode      │
│   (MCP_TRANSPORT=http)        (MCP_TRANSPORT    │
│                                =stdio)          │
│      ↓                             ↓            │
│  ┌────────────────────┐      ┌─────────┐       │
│  │  NestJS HTTP App   │      │   MCP   │       │
│  │  ┌──────────────┐  │      │  stdio  │       │
│  │  │  REST API +  │  │      │ (JSON-  │       │
│  │  │   Swagger    │  │      │  RPC)   │       │
│  │  └──────────────┘  │      └────┬────┘       │
│  │  ┌──────────────┐  │           │            │
│  │  │ MCP HTTP/SSE │  │           │            │
│  │  │  at /mcp     │  │           │            │
│  │  └──────────────┘  │           │            │
│  └─────────┬──────────┘           │            │
│            │                      │            │
│            └──────────────────────┘            │
│                      ↓                         │
│              TimezoneService                   │
│          (Shared Business Logic)               │
└────────────────────────────────────────────────┘
```

**Key insight**: Both modes share the same `TimezoneService`, ensuring consistent behavior. In HTTP mode, the server provides both REST API endpoints and MCP tools/prompts at `/mcp`. In stdio mode, only MCP tools and prompts are available via JSON-RPC. The MCP tools (`src/mcp-tools/tools/*.tool.ts`) wrap `TimezoneService` methods, and MCP prompts (`src/mcp-tools/prompts/*.prompt.ts`) provide conversation templates. Both are auto-discovered by `@rekog/mcp-nest`.

### Module Structure

- **AppModule** - Root module, imports all others, configures MCP transport
- **AuthModule** - OAuth2 authentication (Authorization Code flow only)
  - `OAuth2Strategy` - Generic OAuth2 provider (Google, GitHub, etc.)
  - `JwtStrategy` - Validates JWT bearer tokens
  - `AllowlistService` - Email-based access control
  - `JwtAuthGuard` - Global guard (applied in HTTP mode only)
  - `@Public()` decorator - Mark routes to bypass auth
- **TimezoneModule** - Core timezone business logic
  - `TimezoneService` - Uses `Intl.supportedValuesOf('timeZone')`
  - `TimezoneController` - REST endpoints
- **McpToolsModule** - MCP tool and prompt definitions
  - Tools:
    - `GetRegionsTool` - Wraps `timezoneService.getRegions()`
    - `GetCitiesTool` - Wraps `timezoneService.getCitiesInRegion()`
    - `GetTimezoneInfoTool` - Wraps `timezoneService.getTimeInTimezone()`
  - Prompts:
    - `ExploreTimezonesPrompt` - Guides users to discover regions and cities
    - `GetCurrentTimePrompt` - Helps get current time in a timezone
    - `CompareTimezonesPrompt` - Guides timezone comparison

### MCP Tool Pattern

MCP tools use the `@Tool()` decorator from `@rekog/mcp-nest`:

```typescript
@Injectable()
export class GetRegionsTool {
  constructor(private readonly timezoneService: TimezoneService) {}

  @Tool({
    name: 'get_regions',
    description: 'Get a list of all available timezone regions',
    parameters: z.object({}),  // Zod schema for validation
  })
  async execute() {
    const regions = this.timezoneService.getRegions()
    return {
      content: [{ type: 'text', text: JSON.stringify({ regions, count: regions.length }) }],
    }
  }
}
```

Tools are automatically registered with MCP server and exposed via JSON-RPC `tools/list` and `tools/call`.

### MCP Prompt Pattern

MCP prompts use the `@Prompt()` decorator from `@rekog/mcp-nest` to provide pre-built conversation starters for LLM clients:

```typescript
@Injectable()
export class GetCurrentTimePrompt {
  @Prompt({
    name: 'get_current_time',
    description: 'Get guidance on checking the current time in a specific timezone',
    parameters: z.object({
      timezone: z.string().describe('The IANA timezone identifier'),
    }),
  })
  async execute({ timezone }: { timezone: string }) {
    return {
      description: `Guidance for getting current time in ${timezone}`,
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text: `What is the current time in ${timezone}?`,
          },
        },
        {
          role: 'assistant' as const,
          content: {
            type: 'text' as const,
            text: `I'll get the current time for ${timezone} using the get_timezone_info tool.`,
          },
        },
      ],
    }
  }
}
```

Prompts are automatically registered with MCP server and exposed via JSON-RPC `prompts/list` and `prompts/get`.

### Authentication Architecture

**OAuth2 Flow**:
1. User visits `/auth/login`
2. Redirects to OAuth2 provider (configured via environment variables)
3. Provider callback at `/auth/callback`
4. `OAuth2Strategy` validates user email against `ALLOWED_EMAILS`
5. Returns HTML page displaying JWT token
6. User copies token and includes in `Authorization: Bearer <token>` header

**Global Protection**:
- `JwtAuthGuard` is applied globally in HTTP mode via `app.useGlobalGuards()`
- Routes marked with `@Public()` skip authentication (e.g., `/health`, `/auth/*`)
- **stdio mode has NO authentication** (guard not applied when no HTTP server)

**Client Credentials Flow**:
- Previously supported, intentionally removed
- Code structure preserved for easy re-addition (see comments in `auth.service.ts`, `auth.controller.ts`, `auth.module.ts`)

## Environment Configuration

Copy `example.env` to `.env` and configure:

**Required**:
- `JWT_SECRET` - Secret key for signing JWT tokens
- `OAUTH2_*` - OAuth2 provider URLs, client ID/secret, callback URL, scope
- `ALLOWED_EMAILS` - Comma-separated list of allowed email addresses

**Optional**:
- `PORT` - HTTP server port (default: 3000)
- `MCP_TRANSPORT` - `stdio` or `http` (default: http)
- `JWT_EXPIRES_IN` - Token expiration in seconds (default: 3600)
- `GCLOUD_PROJECT_ID`, `GCLOUD_REGION` - For Google Cloud deployment

**Note**: The file is named `example.env` (not `.env.example`) for consistent syntax highlighting.

**Runtime Mode**:
- When `MCP_TRANSPORT=http` (or unset): Full HTTP server with REST API, Swagger, and MCP HTTP endpoint
- When `MCP_TRANSPORT=stdio`: No HTTP server, pure stdio MCP communication

## Testing Strategy

### Test File Organization

- **Unit tests**: `*.spec.ts` files next to source files
- **E2E tests**: `test/*.e2e.spec.ts` directory
- **Test helpers**:
  - `test/test-config.helper.ts` - Mock `ConfigService` for E2E tests
  - `src/main.test-helper.ts` - Exports `bootstrap()` for testing entry point

### ConfigService Mocking

Due to `ConfigModule.forRoot({ isGlobal: true })`, some E2E tests override the provider:

```typescript
const moduleFixture = await Test.createTestingModule({
  imports: [AppModule],
})
  .overrideProvider(ConfigService)
  .useValue(createMockConfigService())
  .compile()
```

### Known Test Issues

Some E2E tests fail due to ConfigModule global registration preventing proper mocking. These are pre-existing issues that don't affect production functionality.

## Git Hooks

- **Pre-commit** (Husky + lint-staged): ESLint + Prettier on staged `*.ts` files
- **Pre-push**: Runs `pnpm lint`, `pnpm typecheck`, `pnpm test:cov`

## Package Manager

**pnpm only** - Enforced via `packageManager` field in `package.json` and Corepack. The exact version (10.18.3) is locked.

Node.js version managed via `.node-version` file (requires fnm or nvm).

## Adding New MCP Tools

1. Create tool file in `src/mcp-tools/tools/my-tool.tool.ts`
2. Use `@Tool()` decorator with Zod schema for parameters
3. Inject `TimezoneService` or other dependencies via constructor
4. Return `{ content: [{ type: 'text', text: JSON.stringify(result) }] }`
5. Add to `McpToolsModule` providers and exports
6. Create corresponding `*.spec.ts` unit test

## Adding New MCP Prompts

1. Create prompt file in `src/mcp-tools/prompts/my-prompt.prompt.ts`
2. Use `@Prompt()` decorator with:
   - `name` - Unique identifier (e.g., "my_prompt")
   - `description` - What guidance this prompt provides
   - `parameters` - Zod schema with string types only (all optional or required)
3. Return object with:
   - `description` (optional) - Contextual description
   - `messages` - Array of user/assistant message exchanges
4. Each message must have:
   - `role`: `'user'` or `'assistant'`
   - `content`: `{ type: 'text', text: 'message content' }`
5. Add to `McpToolsModule` providers and exports
6. Create corresponding `*.spec.ts` unit test

**Example prompts in this project:**
- `ExploreTimezonesPrompt` - No parameters, guides general exploration
- `GetCurrentTimePrompt` - Single `timezone` parameter
- `CompareTimezonesPrompt` - Two parameters (`timezone1`, `timezone2`)

## Adding New Authentication Flows

To re-add Client Credentials or add other OAuth2 flows:

1. Create strategy in `src/auth/strategies/`
2. Add to `AuthModule` providers
3. Add controller endpoint in `src/auth/auth.controller.ts`
4. Add service method in `src/auth/auth.service.ts`
5. Update environment configuration in `example.env`
6. Update `test/test-config.helper.ts` mock config

Comments are preserved in the code indicating where to add these components.

## Deployment

The project deploys to Google Cloud Run via `scripts/deploy.sh`.

### Prerequisites

**Before first deployment**, you must set up secrets in Google Cloud Secret Manager:

```bash
# 1. Enable Secret Manager API (first time only)
gcloud services enable secretmanager.googleapis.com

# 2. Create required secrets (see docs/SECRETS_SETUP.md for complete instructions)
echo -n "$(openssl rand -hex 32)" | gcloud secrets create jwt-secret --data-file=-
echo -n "YOUR_CLIENT_ID" | gcloud secrets create oauth2-client-id --data-file=-
echo -n "YOUR_CLIENT_SECRET" | gcloud secrets create oauth2-client-secret --data-file=-
echo -n "user@example.com" | gcloud secrets create allowed-emails --data-file=-
```

### Deployment Process

The deployment script:
- Builds Docker image
- Pushes to Google Artifact Registry
- Deploys to Cloud Run with:
  - **Non-sensitive env vars** set in `cloudbuild.yaml` (OAuth2 URLs, callback URL, etc.)
  - **Sensitive values** from Google Secret Manager (JWT secret, OAuth2 credentials, allowed emails)
- Saves production URL to `latest-prod-url.txt`

### Configuration Strategy

**Environment-specific values:**
- **Local (.env)**: `OAUTH2_CALLBACK_URL=http://localhost:3000/auth/callback`
- **Production (cloudbuild.yaml)**: `OAUTH2_CALLBACK_URL=https://your-service.a.run.app/auth/callback`

**Security model:**
- Non-sensitive config → `cloudbuild.yaml` (e.g., OAuth2 provider URLs, MCP_TRANSPORT)
- Sensitive secrets → Google Secret Manager (e.g., JWT_SECRET, OAUTH2_CLIENT_SECRET)

See `docs/SECRETS_SETUP.md` for complete secret management instructions.
