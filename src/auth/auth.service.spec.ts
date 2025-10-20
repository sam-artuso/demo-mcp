import { describe, it, beforeEach, expect, vi } from 'vitest'
import { Test } from '@nestjs/testing'
import { AuthService } from './auth.service'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import { OAuth2User } from './strategies/oauth2.strategy'

describe('AuthService', () => {
  let authService: AuthService
  let mockJwtSign: ReturnType<typeof vi.fn>
  let mockConfigGet: ReturnType<typeof vi.fn>

  beforeEach(async () => {
    // Create fresh mocks for each test
    mockJwtSign = vi.fn().mockReturnValue('mocked-jwt-token')
    mockConfigGet = vi.fn((key: string, defaultValue?: string) => {
      if (key === 'JWT_EXPIRES_IN') return '3600'
      return defaultValue
    })

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: JwtService,
          useValue: {
            sign: mockJwtSign,
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: mockConfigGet,
          },
        },
      ],
    }).compile()

    authService = moduleRef.get<AuthService>(AuthService)
  })

  it('should be defined', () => {
    expect(authService).toBeDefined()
  })

  describe('loginWithOAuth2', () => {
    it('should generate JWT token for OAuth2 user', async () => {
      const user: OAuth2User = {
        email: 'test@example.com',
        name: 'Test User',
        provider: 'oauth2',
      }

      const result = await authService.loginWithOAuth2(user)

      expect(result).toEqual({
        access_token: 'mocked-jwt-token',
        token_type: 'Bearer',
        expires_in: 3600,
      })
    })

    it('should call jwtService.sign with correct payload', async () => {
      const user: OAuth2User = {
        email: 'test@example.com',
        name: 'Test User',
        provider: 'oauth2',
      }

      await authService.loginWithOAuth2(user)

      expect(mockJwtSign).toHaveBeenCalledWith({
        sub: 'test@example.com',
        type: 'user',
      })
      expect(mockJwtSign).toHaveBeenCalledTimes(1)
    })

    it('should use JWT_EXPIRES_IN from config', async () => {
      const user: OAuth2User = {
        email: 'test@example.com',
        name: 'Test User',
        provider: 'oauth2',
      }

      await authService.loginWithOAuth2(user)

      expect(mockConfigGet).toHaveBeenCalledWith('JWT_EXPIRES_IN', '3600')
    })

    it('should use default expiration when JWT_EXPIRES_IN is not set', async () => {
      mockConfigGet.mockImplementation((key: string, defaultValue?: string) => {
        return defaultValue
      })

      const user: OAuth2User = {
        email: 'test@example.com',
        name: 'Test User',
        provider: 'oauth2',
      }

      const result = await authService.loginWithOAuth2(user)

      expect(result.expires_in).toBe(3600)
    })

    it('should handle custom expiration time', async () => {
      mockConfigGet.mockImplementation((key: string, defaultValue?: string) => {
        if (key === 'JWT_EXPIRES_IN') return '7200'
        return defaultValue
      })

      const user: OAuth2User = {
        email: 'test@example.com',
        name: 'Test User',
        provider: 'oauth2',
      }

      const result = await authService.loginWithOAuth2(user)

      expect(result.expires_in).toBe(7200)
    })

    it('should return token_type as Bearer', async () => {
      const user: OAuth2User = {
        email: 'test@example.com',
        name: 'Test User',
        provider: 'oauth2',
      }

      const result = await authService.loginWithOAuth2(user)

      expect(result.token_type).toBe('Bearer')
    })

    it('should handle user without name', async () => {
      const user: OAuth2User = {
        email: 'noname@example.com',
        provider: 'oauth2',
      }

      const result = await authService.loginWithOAuth2(user)

      expect(result.access_token).toBe('mocked-jwt-token')
      expect(mockJwtSign).toHaveBeenCalledWith({
        sub: 'noname@example.com',
        type: 'user',
      })
    })

    it('should handle different email formats', async () => {
      const testEmails = [
        'user@example.com',
        'test.user@example.co.uk',
        'admin+tag@subdomain.example.com',
      ]

      for (const email of testEmails) {
        mockJwtSign.mockClear()

        const user: OAuth2User = {
          email,
          name: 'Test User',
          provider: 'oauth2',
        }

        const result = await authService.loginWithOAuth2(user)

        expect(result.access_token).toBe('mocked-jwt-token')
        expect(mockJwtSign).toHaveBeenCalledWith({
          sub: email,
          type: 'user',
        })
      }
    })

    it('should handle non-numeric JWT_EXPIRES_IN gracefully', async () => {
      mockConfigGet.mockImplementation((key: string, defaultValue?: string) => {
        if (key === 'JWT_EXPIRES_IN') return 'invalid'
        return defaultValue
      })

      const user: OAuth2User = {
        email: 'test@example.com',
        name: 'Test User',
        provider: 'oauth2',
      }

      const result = await authService.loginWithOAuth2(user)

      // parseInt('invalid', 10) returns NaN
      expect(result.expires_in).toBeNaN()
    })

    it('should return TokenResponseDto with correct structure', async () => {
      const user: OAuth2User = {
        email: 'test@example.com',
        name: 'Test User',
        provider: 'oauth2',
      }

      const result = await authService.loginWithOAuth2(user)

      expect(result).toHaveProperty('access_token')
      expect(result).toHaveProperty('token_type')
      expect(result).toHaveProperty('expires_in')
      expect(typeof result.access_token).toBe('string')
      expect(typeof result.token_type).toBe('string')
      expect(typeof result.expires_in).toBe('number')
    })
  })
})
