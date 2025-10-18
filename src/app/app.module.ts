import { Module } from '@nestjs/common'
import { randomUUID } from 'crypto'
import { McpModule, McpTransportType } from '@rekog/mcp-nest'
import { AppController } from './app.controller'
import { AppService } from './app.service'
import { TimezoneModule } from '../timezone/timezone.module'
import { McpToolsModule } from '../mcp-tools/mcp-tools.module'

@Module({
  imports: [
    TimezoneModule,
    McpToolsModule,
    McpModule.forRoot({
      name: 'timezone-mcp-server',
      version: '1.0.0',
      capabilities: {
        tools: {},
      },
      transport:
        process.env.MCP_TRANSPORT === 'stdio'
          ? McpTransportType.STDIO
          : McpTransportType.STREAMABLE_HTTP,
      mcpEndpoint: '/mcp',
      streamableHttp: {
        enableJsonResponse: false,
        sessionIdGenerator: () => randomUUID(),
      },
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
