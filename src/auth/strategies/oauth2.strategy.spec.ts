import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ConfigService } from '@nestjs/config'
import { UnauthorizedException } from '@nestjs/common'
import { OAuth2Strategy } from './oauth2.strategy'
import { AllowlistService } from '../allowlist.service'

describe('OAuth2Strategy', () => {
  let strategy: OAuth2Strategy
  let mockConfigGet: ReturnType<typeof vi.fn>
  let mockIsEmailAllowed: ReturnType<typeof vi.fn>
  let mockFetch: ReturnType<typeof vi.fn>

  beforeEach(() => {
    // Reset global fetch mock
    mockFetch = vi.fn()
    vi.stubGlobal('fetch', mockFetch)

    mockConfigGet = vi.fn((key: string, defaultValue?: string) => {
      const config: Record<string, string> = {
        OAUTH2_AUTHORIZATION_URL: 'https://provider.com/oauth/authorize',
        OAUTH2_TOKEN_URL: 'https://provider.com/oauth/token',
        OAUTH2_CLIENT_ID: 'test-client-id',
        OAUTH2_CLIENT_SECRET: 'test-client-secret',
        OAUTH2_CALLBACK_URL: 'http://localhost:3000/auth/callback',
        OAUTH2_SCOPE: 'openid email profile',
        OAUTH2_USER_INFO_URL: 'https://provider.com/oauth/userinfo',
      }
      return config[key] || defaultValue
    })

    mockIsEmailAllowed = vi.fn().mockReturnValue(true)
  })

  describe('constructor', () => {
    it('should create strategy with complete configuration', () => {
      const configService = { get: mockConfigGet } as unknown as ConfigService
      const allowlistService = {
        isEmailAllowed: mockIsEmailAllowed,
      } as unknown as AllowlistService

      expect(() => {
        strategy = new OAuth2Strategy(configService, allowlistService)
      }).not.toThrow()

      expect(strategy).toBeDefined()
      expect(mockConfigGet).toHaveBeenCalledWith('OAUTH2_AUTHORIZATION_URL')
      expect(mockConfigGet).toHaveBeenCalledWith('OAUTH2_TOKEN_URL')
      expect(mockConfigGet).toHaveBeenCalledWith('OAUTH2_CLIENT_ID')
      expect(mockConfigGet).toHaveBeenCalledWith('OAUTH2_CLIENT_SECRET')
      expect(mockConfigGet).toHaveBeenCalledWith('OAUTH2_CALLBACK_URL')
    })

    it('should use default scope when not configured', () => {
      mockConfigGet = vi.fn((key: string, defaultValue?: string) => {
        if (key === 'OAUTH2_SCOPE') return defaultValue
        const config: Record<string, string> = {
          OAUTH2_AUTHORIZATION_URL: 'https://provider.com/oauth/authorize',
          OAUTH2_TOKEN_URL: 'https://provider.com/oauth/token',
          OAUTH2_CLIENT_ID: 'test-client-id',
          OAUTH2_CLIENT_SECRET: 'test-client-secret',
          OAUTH2_CALLBACK_URL: 'http://localhost:3000/auth/callback',
        }
        return config[key]
      })

      const configService = { get: mockConfigGet } as unknown as ConfigService
      const allowlistService = {
        isEmailAllowed: mockIsEmailAllowed,
      } as unknown as AllowlistService

      strategy = new OAuth2Strategy(configService, allowlistService)
      expect(strategy).toBeDefined()
      expect(mockConfigGet).toHaveBeenCalledWith('OAUTH2_SCOPE', 'openid email profile')
    })

    it('should throw error when authorization URL is missing', () => {
      mockConfigGet = vi.fn((key: string) => {
        if (key === 'OAUTH2_AUTHORIZATION_URL') return undefined
        const config: Record<string, string> = {
          OAUTH2_TOKEN_URL: 'https://provider.com/oauth/token',
          OAUTH2_CLIENT_ID: 'test-client-id',
          OAUTH2_CLIENT_SECRET: 'test-client-secret',
          OAUTH2_CALLBACK_URL: 'http://localhost:3000/auth/callback',
        }
        return config[key]
      })

      const configService = { get: mockConfigGet } as unknown as ConfigService
      const allowlistService = {
        isEmailAllowed: mockIsEmailAllowed,
      } as unknown as AllowlistService

      expect(() => {
        new OAuth2Strategy(configService, allowlistService)
      }).toThrow('OAuth2 configuration is incomplete')
    })

    it('should throw error when token URL is missing', () => {
      mockConfigGet = vi.fn((key: string) => {
        if (key === 'OAUTH2_TOKEN_URL') return undefined
        const config: Record<string, string> = {
          OAUTH2_AUTHORIZATION_URL: 'https://provider.com/oauth/authorize',
          OAUTH2_CLIENT_ID: 'test-client-id',
          OAUTH2_CLIENT_SECRET: 'test-client-secret',
          OAUTH2_CALLBACK_URL: 'http://localhost:3000/auth/callback',
        }
        return config[key]
      })

      const configService = { get: mockConfigGet } as unknown as ConfigService
      const allowlistService = {
        isEmailAllowed: mockIsEmailAllowed,
      } as unknown as AllowlistService

      expect(() => {
        new OAuth2Strategy(configService, allowlistService)
      }).toThrow('OAuth2 configuration is incomplete')
    })

    it('should throw error when client ID is missing', () => {
      mockConfigGet = vi.fn((key: string) => {
        if (key === 'OAUTH2_CLIENT_ID') return undefined
        const config: Record<string, string> = {
          OAUTH2_AUTHORIZATION_URL: 'https://provider.com/oauth/authorize',
          OAUTH2_TOKEN_URL: 'https://provider.com/oauth/token',
          OAUTH2_CLIENT_SECRET: 'test-client-secret',
          OAUTH2_CALLBACK_URL: 'http://localhost:3000/auth/callback',
        }
        return config[key]
      })

      const configService = { get: mockConfigGet } as unknown as ConfigService
      const allowlistService = {
        isEmailAllowed: mockIsEmailAllowed,
      } as unknown as AllowlistService

      expect(() => {
        new OAuth2Strategy(configService, allowlistService)
      }).toThrow('OAuth2 configuration is incomplete')
    })

    it('should throw error when client secret is missing', () => {
      mockConfigGet = vi.fn((key: string) => {
        if (key === 'OAUTH2_CLIENT_SECRET') return undefined
        const config: Record<string, string> = {
          OAUTH2_AUTHORIZATION_URL: 'https://provider.com/oauth/authorize',
          OAUTH2_TOKEN_URL: 'https://provider.com/oauth/token',
          OAUTH2_CLIENT_ID: 'test-client-id',
          OAUTH2_CALLBACK_URL: 'http://localhost:3000/auth/callback',
        }
        return config[key]
      })

      const configService = { get: mockConfigGet } as unknown as ConfigService
      const allowlistService = {
        isEmailAllowed: mockIsEmailAllowed,
      } as unknown as AllowlistService

      expect(() => {
        new OAuth2Strategy(configService, allowlistService)
      }).toThrow('OAuth2 configuration is incomplete')
    })

    it('should throw error when callback URL is missing', () => {
      mockConfigGet = vi.fn((key: string) => {
        if (key === 'OAUTH2_CALLBACK_URL') return undefined
        const config: Record<string, string> = {
          OAUTH2_AUTHORIZATION_URL: 'https://provider.com/oauth/authorize',
          OAUTH2_TOKEN_URL: 'https://provider.com/oauth/token',
          OAUTH2_CLIENT_ID: 'test-client-id',
          OAUTH2_CLIENT_SECRET: 'test-client-secret',
        }
        return config[key]
      })

      const configService = { get: mockConfigGet } as unknown as ConfigService
      const allowlistService = {
        isEmailAllowed: mockIsEmailAllowed,
      } as unknown as AllowlistService

      expect(() => {
        new OAuth2Strategy(configService, allowlistService)
      }).toThrow('OAuth2 configuration is incomplete')
    })
  })

  describe('validate', () => {
    beforeEach(() => {
      const configService = { get: mockConfigGet } as unknown as ConfigService
      const allowlistService = {
        isEmailAllowed: mockIsEmailAllowed,
      } as unknown as AllowlistService

      strategy = new OAuth2Strategy(configService, allowlistService)
    })

    it('should validate user with email field', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          email: 'user@example.com',
          name: 'Test User',
        }),
      })

      const result = await strategy.validate('access-token', 'refresh-token', {})

      expect(mockFetch).toHaveBeenCalledWith('https://provider.com/oauth/userinfo', {
        headers: {
          Authorization: 'Bearer access-token',
        },
      })

      expect(mockIsEmailAllowed).toHaveBeenCalledWith('user@example.com')

      expect(result).toEqual({
        email: 'user@example.com',
        name: 'Test User',
        provider: 'oauth2',
      })
    })

    it('should validate user with emailAddress field', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          emailAddress: 'user@example.com',
          displayName: 'Test User',
        }),
      })

      const result = await strategy.validate('access-token', 'refresh-token', {})

      expect(result).toEqual({
        email: 'user@example.com',
        name: 'Test User',
        provider: 'oauth2',
      })
    })

    it('should validate user with mail field', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          mail: 'user@example.com',
          given_name: 'Test',
        }),
      })

      const result = await strategy.validate('access-token', 'refresh-token', {})

      expect(result).toEqual({
        email: 'user@example.com',
        name: 'Test',
        provider: 'oauth2',
      })
    })

    it('should validate user without name', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          email: 'user@example.com',
        }),
      })

      const result = await strategy.validate('access-token', 'refresh-token', {})

      expect(result).toEqual({
        email: 'user@example.com',
        name: undefined,
        provider: 'oauth2',
      })
    })

    it('should throw UnauthorizedException when user info URL is not configured', async () => {
      mockConfigGet = vi.fn((key: string, defaultValue?: string) => {
        if (key === 'OAUTH2_USER_INFO_URL') return undefined
        const config: Record<string, string> = {
          OAUTH2_AUTHORIZATION_URL: 'https://provider.com/oauth/authorize',
          OAUTH2_TOKEN_URL: 'https://provider.com/oauth/token',
          OAUTH2_CLIENT_ID: 'test-client-id',
          OAUTH2_CLIENT_SECRET: 'test-client-secret',
          OAUTH2_CALLBACK_URL: 'http://localhost:3000/auth/callback',
          OAUTH2_SCOPE: 'openid email profile',
        }
        return config[key] || defaultValue
      })

      const configService = { get: mockConfigGet } as unknown as ConfigService
      const allowlistService = {
        isEmailAllowed: mockIsEmailAllowed,
      } as unknown as AllowlistService

      strategy = new OAuth2Strategy(configService, allowlistService)

      await expect(strategy.validate('access-token', 'refresh-token', {})).rejects.toThrow(
        UnauthorizedException,
      )
      await expect(strategy.validate('access-token', 'refresh-token', {})).rejects.toThrow(
        'OAuth2 user info URL not configured',
      )
    })

    it('should throw UnauthorizedException when fetch fails', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
      })

      await expect(strategy.validate('access-token', 'refresh-token', {})).rejects.toThrow(
        UnauthorizedException,
      )
      await expect(strategy.validate('access-token', 'refresh-token', {})).rejects.toThrow(
        'Failed to fetch user info from OAuth2 provider',
      )
    })

    it('should throw UnauthorizedException when email is missing', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          name: 'Test User',
        }),
      })

      await expect(strategy.validate('access-token', 'refresh-token', {})).rejects.toThrow(
        UnauthorizedException,
      )
      await expect(strategy.validate('access-token', 'refresh-token', {})).rejects.toThrow(
        'No email found in OAuth2 user info',
      )
    })

    it('should throw UnauthorizedException when email is not a string', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          email: 123,
          name: 'Test User',
        }),
      })

      await expect(strategy.validate('access-token', 'refresh-token', {})).rejects.toThrow(
        UnauthorizedException,
      )
      await expect(strategy.validate('access-token', 'refresh-token', {})).rejects.toThrow(
        'No email found in OAuth2 user info',
      )
    })

    it('should throw UnauthorizedException when email is not in allowlist', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          email: 'unauthorized@example.com',
          name: 'Test User',
        }),
      })

      mockIsEmailAllowed.mockReturnValue(false)

      await expect(strategy.validate('access-token', 'refresh-token', {})).rejects.toThrow(
        UnauthorizedException,
      )
      await expect(strategy.validate('access-token', 'refresh-token', {})).rejects.toThrow(
        'Email unauthorized@example.com is not authorized to access this application',
      )
    })

    it('should throw UnauthorizedException when fetch throws error', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'))

      await expect(strategy.validate('access-token', 'refresh-token', {})).rejects.toThrow(
        UnauthorizedException,
      )
      await expect(strategy.validate('access-token', 'refresh-token', {})).rejects.toThrow(
        'Failed to validate OAuth2 user',
      )
    })

    it('should re-throw UnauthorizedException as-is', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => {
          throw new UnauthorizedException('Custom error')
        },
      })

      await expect(strategy.validate('access-token', 'refresh-token', {})).rejects.toThrow(
        UnauthorizedException,
      )
      await expect(strategy.validate('access-token', 'refresh-token', {})).rejects.toThrow(
        'Custom error',
      )
    })
  })
})
