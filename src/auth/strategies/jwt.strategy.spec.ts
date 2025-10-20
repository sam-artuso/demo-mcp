import { describe, it, expect, beforeEach, vi } from 'vitest'
import { Test, TestingModule } from '@nestjs/testing'
import { ConfigService } from '@nestjs/config'
import { UnauthorizedException } from '@nestjs/common'
import { JwtStrategy } from './jwt.strategy'
import { JwtPayload } from '../interfaces/jwt-payload.interface'

describe('JwtStrategy', () => {
  let strategy: JwtStrategy

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        {
          provide: ConfigService,
          useValue: {
            get: vi.fn().mockReturnValue('test-secret'),
          },
        },
      ],
    }).compile()

    strategy = module.get<JwtStrategy>(JwtStrategy)
  })

  it('should be defined', () => {
    expect(strategy).toBeDefined()
  })

  describe('validate', () => {
    it('should return payload for valid user token', async () => {
      const payload: JwtPayload = {
        sub: 'test@example.com',
        type: 'user',
      }

      const result = await strategy.validate(payload)

      expect(result).toEqual(payload)
    })

    it('should return payload for valid client token', async () => {
      const payload: JwtPayload = {
        sub: 'test-client',
        type: 'client',
      }

      const result = await strategy.validate(payload)

      expect(result).toEqual(payload)
    })

    it('should throw UnauthorizedException if sub is missing', async () => {
      const payload = {
        type: 'user',
      } as JwtPayload

      await expect(strategy.validate(payload)).rejects.toThrow(UnauthorizedException)
    })

    it('should throw UnauthorizedException if type is missing', async () => {
      const payload = {
        sub: 'test@example.com',
      } as JwtPayload

      await expect(strategy.validate(payload)).rejects.toThrow(UnauthorizedException)
    })
  })
})
