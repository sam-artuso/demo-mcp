import { describe, it, expect, beforeEach, vi } from 'vitest'
import { Test, TestingModule } from '@nestjs/testing'
import { ConfigService } from '@nestjs/config'
import { McpAuthGuardModule } from './mcp-auth-guard.module'
import { AllowlistService } from './allowlist.service'
import { EmailAllowlistGuard } from './email-allowlist.guard'

describe('McpAuthGuardModule', () => {
  let module: TestingModule

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [McpAuthGuardModule],
      providers: [
        {
          provide: ConfigService,
          useValue: {
            get: vi.fn().mockReturnValue('test@example.com'),
          },
        },
      ],
    }).compile()
  })

  it('should be defined', () => {
    expect(module).toBeDefined()
  })

  it('should provide AllowlistService', () => {
    const service = module.get<AllowlistService>(AllowlistService)
    expect(service).toBeDefined()
    expect(service).toBeInstanceOf(AllowlistService)
  })

  it('should provide EmailAllowlistGuard', () => {
    const guard = module.get<EmailAllowlistGuard>(EmailAllowlistGuard)
    expect(guard).toBeDefined()
    expect(guard).toBeInstanceOf(EmailAllowlistGuard)
  })

  it('should export AllowlistService', () => {
    const service = module.get<AllowlistService>(AllowlistService)
    expect(service).toBeDefined()
  })

  it('should export EmailAllowlistGuard', () => {
    const guard = module.get<EmailAllowlistGuard>(EmailAllowlistGuard)
    expect(guard).toBeDefined()
  })
})
