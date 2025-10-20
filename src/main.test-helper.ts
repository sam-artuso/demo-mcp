import { NestFactory, Reflector } from '@nestjs/core'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import { AppModule } from './app/app.module'
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard'

/**
 * Bootstrap function exported for testing purposes
 * This is the same logic as in main.ts but exported for unit tests
 */
export async function bootstrap() {
  const isStdioMode = process.env.MCP_TRANSPORT === 'stdio'

  if (isStdioMode) {
    // STDIO mode: no HTTP server, no logging to stdout
    await NestFactory.createApplicationContext(AppModule, {
      logger: false, // Disable all logging to keep stdout clean for JSON-RPC
    })
  } else {
    // HTTP mode: standard web server with Swagger docs
    const app = await NestFactory.create(AppModule)

    // Apply global JWT authentication guard
    const reflector = app.get(Reflector)
    app.useGlobalGuards(new JwtAuthGuard(reflector))

    const port = parseInt(process.env.PORT || '3000', 10)

    // Swagger/OpenAPI configuration
    // Use relative URL for server - works in both local and production without hardcoding
    const config = new DocumentBuilder()
      .setTitle('Timezone MCP Server API')
      .setDescription(
        'MCP (Model Context Protocol) server for timezone operations that LLMs like ChatGPT or Claude can call. ' +
          'Provides endpoints to get available regions, cities, and current time in any timezone with ISO 8601 formatted timestamps. ' +
          'Also includes MCP (Model Context Protocol) endpoint at /mcp for AI tools integration. ' +
          'Authentication is required for all endpoints except /health.',
      )
      .setVersion('1.0')
      // Empty string = relative to current domain (works locally and in production)
      .addServer('', 'Current server')
      .addBearerAuth()
      .addBasicAuth()
      .addTag('auth', 'Authentication endpoints')
      .addTag('health', 'Health check endpoints')
      .addTag('timezones', 'Timezone information endpoints')
      .build()

    const documentFactory = () => SwaggerModule.createDocument(app, config)
    SwaggerModule.setup('api', app, documentFactory, {
      customCss: `
        /* Styling for the login button in Swagger UI topbar */
        #auth-token-button {
          margin-left: auto;
          margin-right: 10px;
          padding: 4px 10px;
          background: #4CAF50;
          color: white;
          text-decoration: none;
          border-radius: 3px;
          font-size: 13px;
          font-weight: 500;
          display: inline-block;
          text-align: center;
          /* Override Swagger's default width with !important */
          width: 65px !important;
          min-width: 65px !important;
          max-width: 65px !important;
        }
      `,
      customJsStr: `
        // Add authentication link to Swagger UI topbar
        // This provides a convenient way for developers to get a JWT token
        // without having to remember the /auth/login URL
        (function addAuthButton() {
          const topbar = document.querySelector('.topbar-wrapper');
          if (topbar && !document.getElementById('auth-token-button')) {
            const authButton = document.createElement('a');
            authButton.id = 'auth-token-button';
            authButton.href = '/auth/login';
            authButton.textContent = 'Log in';
            authButton.target = '_blank';
            topbar.appendChild(authButton);
          } else if (!document.getElementById('auth-token-button')) {
            // Retry if Swagger UI hasn't loaded yet
            setTimeout(addAuthButton, 100);
          }
        })();
      `,
    })

    await app.listen(port)
  }
}
