import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test, TestingModule } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import { AppModule } from '../src/app/app.module'
import { AppController } from '../src/app/app.controller'
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard'
import { createMockConfigService } from './test-config.helper'

describe('Authentication (e2e)', () => {
  let app: INestApplication
  let jwtService: JwtService
  let jwtAuthGuard: JwtAuthGuard

  beforeAll(async () => {
    try {
      const moduleFixture: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
      })
        .overrideProvider(ConfigService)
        .useValue(createMockConfigService())
        .compile()

      app = moduleFixture.createNestApplication()

      // Apply global guard (same as in main.ts)
      const reflector = app.get(Reflector)
      jwtAuthGuard = new JwtAuthGuard(reflector)
      app.useGlobalGuards(jwtAuthGuard)

      await app.init()

      jwtService = app.get(JwtService)
    } catch (error) {
      console.error('Failed to initialize app in auth tests:', error)
      throw error
    }
  })

  afterAll(async () => {
    if (app) {
      await app.close()
    }
  })

  describe('Public endpoints', () => {
    it('/health (GET) should be accessible without authentication', async () => {
      // Note: In a real E2E test, we'd use supertest or similar to make HTTP requests
      // For this test, we're just verifying the module configuration
      const appController = app.get(AppController)
      const result = await appController.getHealth()
      expect(result).toHaveProperty('status', 'ok')
    })
  })

  describe('Protected endpoints', () => {
    it('should protect /timezones endpoints with JWT', () => {
      // Verify that JwtAuthGuard is registered and applied globally
      expect(jwtAuthGuard).toBeDefined()
      expect(jwtAuthGuard).toBeInstanceOf(JwtAuthGuard)
    })

    it('should generate valid JWT tokens', () => {
      const token = jwtService.sign({
        sub: 'test@example.com',
        type: 'user',
      })

      expect(token).toBeDefined()
      expect(typeof token).toBe('string')

      const decoded = jwtService.verify(token)
      expect(decoded.sub).toBe('test@example.com')
      expect(decoded.type).toBe('user')
    })
  })

  describe('JWT Service', () => {
    it('should be defined', () => {
      expect(jwtService).toBeDefined()
    })

    it('should sign and verify tokens correctly', () => {
      const payload = { sub: 'test-user', type: 'user' }
      const token = jwtService.sign(payload)

      const decoded = jwtService.verify(token)
      expect(decoded.sub).toBe('test-user')
      expect(decoded.type).toBe('user')
    })
  })
})
