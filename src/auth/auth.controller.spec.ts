import { describe, it, expect, beforeEach, vi } from 'vitest'
import { Test } from '@nestjs/testing'
import { AuthController } from './auth.controller'
import { AuthService } from './auth.service'
import { OAuth2User } from './strategies/oauth2.strategy'
import { Request, Response } from 'express'

describe('AuthController', () => {
  let authController: AuthController
  let mockLoginWithOAuth2: ReturnType<typeof vi.fn>

  beforeEach(async () => {
    mockLoginWithOAuth2 = vi.fn().mockResolvedValue({
      access_token: 'test-jwt-token',
      token_type: 'Bearer',
      expires_in: 3600,
    })

    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            loginWithOAuth2: mockLoginWithOAuth2,
          },
        },
      ],
    }).compile()

    authController = moduleRef.get<AuthController>(AuthController)
  })

  it('should be defined', () => {
    expect(authController).toBeDefined()
  })

  describe('login', () => {
    it('should exist and be callable', () => {
      // The login method is handled by Passport OAuth2 strategy
      // We just verify it exists and can be called
      expect(authController.login).toBeDefined()
      expect(typeof authController.login).toBe('function')

      // Call it to ensure no errors
      const result = authController.login()
      expect(result).toBeUndefined()
    })
  })

  describe('callback', () => {
    let mockRequest: Partial<Request>
    let mockResponse: Partial<Response>
    let mockSetHeader: ReturnType<typeof vi.fn>
    let mockSend: ReturnType<typeof vi.fn>

    beforeEach(() => {
      const mockUser: OAuth2User = {
        email: 'test@example.com',
        name: 'Test User',
        provider: 'oauth2',
      }

      mockSetHeader = vi.fn()
      mockSend = vi.fn()

      mockRequest = {
        user: mockUser,
      }

      mockResponse = {
        setHeader: mockSetHeader,
        send: mockSend,
      }
    })

    it('should generate JWT token and return HTML response', async () => {
      await authController.callback(mockRequest as Request, mockResponse as Response)

      expect(mockLoginWithOAuth2).toHaveBeenCalledWith({
        email: 'test@example.com',
        name: 'Test User',
        provider: 'oauth2',
      })

      expect(mockSetHeader).toHaveBeenCalledWith('Content-Type', 'text/html')
      expect(mockSend).toHaveBeenCalled()

      const htmlResponse = mockSend.mock.calls[0][0] as string
      expect(htmlResponse).toContain('<!DOCTYPE html>')
      expect(htmlResponse).toContain('Authentication Successful')
    })

    it('should include user email in HTML response', async () => {
      await authController.callback(mockRequest as Request, mockResponse as Response)

      const htmlResponse = mockSend.mock.calls[0][0] as string
      expect(htmlResponse).toContain('test@example.com')
      expect(htmlResponse).toContain('Welcome, <strong>test@example.com</strong>')
    })

    it('should include JWT token in HTML response', async () => {
      await authController.callback(mockRequest as Request, mockResponse as Response)

      const htmlResponse = mockSend.mock.calls[0][0] as string
      expect(htmlResponse).toContain('test-jwt-token')
      expect(htmlResponse).toContain('Authorization: Bearer test-jwt-token')
    })

    it('should include token expiration time in HTML response', async () => {
      await authController.callback(mockRequest as Request, mockResponse as Response)

      const htmlResponse = mockSend.mock.calls[0][0] as string
      expect(htmlResponse).toContain('3600 seconds')
    })

    it('should include copy token button in HTML response', async () => {
      await authController.callback(mockRequest as Request, mockResponse as Response)

      const htmlResponse = mockSend.mock.calls[0][0] as string
      expect(htmlResponse).toContain('<button class="copy-btn" onclick="copyToken()">')
      expect(htmlResponse).toContain('Copy Token')
      expect(htmlResponse).toContain('function copyToken()')
    })

    it('should handle user without name', async () => {
      const mockUserWithoutName: OAuth2User = {
        email: 'noname@example.com',
        provider: 'oauth2',
      }

      mockRequest.user = mockUserWithoutName

      await authController.callback(mockRequest as Request, mockResponse as Response)

      expect(mockLoginWithOAuth2).toHaveBeenCalledWith({
        email: 'noname@example.com',
        provider: 'oauth2',
      })

      const htmlResponse = mockSend.mock.calls[0][0] as string
      expect(htmlResponse).toContain('noname@example.com')
    })

    it('should propagate errors from authService', async () => {
      mockLoginWithOAuth2.mockRejectedValue(new Error('Token generation failed'))

      await expect(
        authController.callback(mockRequest as Request, mockResponse as Response),
      ).rejects.toThrow('Token generation failed')
    })

    it('should include all required HTML elements', async () => {
      await authController.callback(mockRequest as Request, mockResponse as Response)

      const htmlResponse = mockSend.mock.calls[0][0] as string

      // Verify HTML structure
      expect(htmlResponse).toContain('<!DOCTYPE html>')
      expect(htmlResponse).toContain('<html>')
      expect(htmlResponse).toContain('<head>')
      expect(htmlResponse).toContain('<body>')
      expect(htmlResponse).toContain('<title>Authentication Successful</title>')

      // Verify styling
      expect(htmlResponse).toContain('<style>')
      expect(htmlResponse).toContain('.container')
      expect(htmlResponse).toContain('.token-container')

      // Verify script
      expect(htmlResponse).toContain('<script>')
      expect(htmlResponse).toContain('navigator.clipboard.writeText')
    })
  })
})
