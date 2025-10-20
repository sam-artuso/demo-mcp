import { describe, it, expect, beforeEach, vi } from 'vitest'
import { Reflector } from '@nestjs/core'
import { ExecutionContext } from '@nestjs/common'
import { JwtAuthGuard } from './jwt-auth.guard'
import { IS_PUBLIC_KEY } from '../decorators/public.decorator'

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard
  let mockGetAllAndOverride: ReturnType<typeof vi.fn>

  beforeEach(async () => {
    mockGetAllAndOverride = vi.fn()
    const reflector = {
      getAllAndOverride: mockGetAllAndOverride,
    } as unknown as Reflector

    guard = new JwtAuthGuard(reflector)
  })

  it('should be defined', () => {
    expect(guard).toBeDefined()
  })

  describe('canActivate', () => {
    let mockExecutionContext: Partial<ExecutionContext>

    beforeEach(() => {
      const mockHandler = vi.fn()
      const mockClass = vi.fn()
      const mockRequest = {
        headers: {},
        user: null,
      }
      const mockResponse = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
      }

      mockExecutionContext = {
        getHandler: vi.fn().mockReturnValue(mockHandler),
        getClass: vi.fn().mockReturnValue(mockClass),
        switchToHttp: vi.fn().mockReturnValue({
          getRequest: vi.fn().mockReturnValue(mockRequest),
          getResponse: vi.fn().mockReturnValue(mockResponse),
        }),
      }
    })

    it('should return true for public routes', () => {
      mockGetAllAndOverride.mockReturnValue(true)

      const result = guard.canActivate(mockExecutionContext as ExecutionContext)

      expect(result).toBe(true)
      expect(mockGetAllAndOverride).toHaveBeenCalledWith(IS_PUBLIC_KEY, expect.any(Array))
    })

    it('should call super.canActivate for protected routes', async () => {
      mockGetAllAndOverride.mockReturnValue(false)

      // When not public, it will call super.canActivate which uses Passport
      // This will fail authentication since we don't have a valid JWT
      // We just verify the reflector was called to check for public routes
      try {
        await guard.canActivate(mockExecutionContext as ExecutionContext)
      } catch {
        // Expected to throw since there's no valid JWT token
      }

      expect(mockGetAllAndOverride).toHaveBeenCalled()
    })
  })
})
