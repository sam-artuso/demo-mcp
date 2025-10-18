import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import { AppModule } from './app/app.module'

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

    // Keep the process alive for STDIO communication
    // The StdioService will handle the MCP protocol via stdin/stdout
    await new Promise(() => {
      // This promise never resolves, keeping the process running
    })
  } else {
    // HTTP mode: standard web server with Swagger docs
    const app = await NestFactory.create(AppModule)

    const port = parseInt(process.env.PORT || '3000', 10)

    // Swagger/OpenAPI configuration
    // Use relative URL for server - works in both local and production without hardcoding
    const config = new DocumentBuilder()
      .setTitle('Timezone MCP Server API')
      .setDescription(
        'MCP (Model Context Protocol) server for timezone operations that LLMs like ChatGPT or Claude can call. ' +
          'Provides endpoints to get available regions, cities, and current time in any timezone with ISO 8601 formatted timestamps. ' +
          'Also includes MCP (Model Context Protocol) endpoint at /mcp for AI tools integration.',
      )
      .setVersion('1.0')
      // Empty string = relative to current domain (works locally and in production)
      .addServer('', 'Current server')
      .addTag('health', 'Health check endpoints')
      .addTag('timezones', 'Timezone information endpoints')
      .build()

    const documentFactory = () => SwaggerModule.createDocument(app, config)
    SwaggerModule.setup('api', app, documentFactory)

    await app.listen(port)
    console.log(`\n🚀 Application is running on: ${await app.getUrl()}`)
    console.log(`📚 Swagger UI available at: ${await app.getUrl()}/api`)
    console.log(`🤖 MCP endpoint available at: ${await app.getUrl()}/mcp`)
    console.log(`💚 Health check: ${await app.getUrl()}/health\n`)
  }
}
