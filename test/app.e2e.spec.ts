import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app/app.module';
import { AppController } from '../src/app/app.controller';
import { AppService } from '../src/app/app.service';

describe('AppController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('should be defined', () => {
    expect(app).toBeDefined();
  });

  it('should have AppController', () => {
    const appController = app.get(AppController);
    expect(appController).toBeDefined();
  });

  it('should have AppService', () => {
    const appService = app.get(AppService);
    expect(appService).toBeDefined();
  });

  it('AppService.getHealth should return health status', () => {
    const appService = app.get(AppService);
    const result = appService.getHealth();
    expect(result).toHaveProperty('status', 'ok');
    expect(result).toHaveProperty('timestamp');
  });
});
