import { Module } from '@nestjs/common'
import { randomUUID } from 'crypto'
import { ConfigModule } from '@nestjs/config'
import { McpModule, McpTransportType } from '@rekog/mcp-nest'
import { AppController } from './app.controller'
import { AppService } from './app.service'
import { TimezoneModule } from '../timezone/timezone.module'
import { McpToolsModule } from '../mcp-tools/mcp-tools.module'
import { AuthModule } from '../auth/auth.module'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    AuthModule,
    TimezoneModule,
    McpToolsModule,
    McpModule.forRoot({
      name: 'timezone-mcp-server',
      version: '1.0.0',
      capabilities: {
        tools: {},
        prompts: {},
      },
      // We can't use the ConfigModule here. We would have
      // to use forRootAsync, but the `transport` option
      // seems to be explicitely excluded from that in
      // the @rekog/mcp-nest source code.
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
