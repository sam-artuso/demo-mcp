import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Swagger/OpenAPI configuration
  const config = new DocumentBuilder()
    .setTitle('Timezone MCP Server API')
    .setDescription(
      'MCP (Model Context Protocol) server for timezone operations that LLMs like ChatGPT or Claude can call. ' +
        'Provides endpoints to get available regions, cities, and current time in any timezone with ISO 8601 formatted timestamps.',
    )
    .setVersion('1.0')
    .addServer('http://localhost:3000', 'Local development server')
    .addTag('health', 'Health check endpoints')
    .addTag('timezones', 'Timezone information endpoints')
    .build();

  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, documentFactory);

  await app.listen(3000);
  console.log(`Application is running on: ${await app.getUrl()}`);
  console.log(`Swagger UI available at: ${await app.getUrl()}/api`);
}

bootstrap();
