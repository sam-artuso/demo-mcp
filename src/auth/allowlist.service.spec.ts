import { describe, it, expect, beforeEach } from 'vitest'
import { Test, TestingModule } from '@nestjs/testing'
import { ConfigService } from '@nestjs/config'
import { AllowlistService } from './allowlist.service'

describe('AllowlistService', () => {
  let service: AllowlistService

  describe('with email allowlist configured', () => {
    beforeEach(async () => {
      const module: TestingModule = await Test.createTestingModule({
        providers: [
          AllowlistService,
          {
            provide: ConfigService,
            useValue: {
              get: (key: string) => {
                if (key === 'ALLOWED_EMAILS') {
                  return 'user1@example.com,user2@example.com,User3@Example.COM'
                }
                if (key === 'ALLOWED_CLIENT_IDS') {
                  return 'client-1,client-2'
                }
                return ''
              },
            },
          },
        ],
      }).compile()

      service = module.get<AllowlistService>(AllowlistService)
    })

    it('should be defined', () => {
      expect(service).toBeDefined()
    })

    describe('isEmailAllowed', () => {
      it('should allow emails in the allowlist', () => {
        expect(service.isEmailAllowed('user1@example.com')).toBe(true)
        expect(service.isEmailAllowed('user2@example.com')).toBe(true)
      })

      it('should be case-insensitive', () => {
        expect(service.isEmailAllowed('USER1@EXAMPLE.COM')).toBe(true)
        expect(service.isEmailAllowed('User2@Example.com')).toBe(true)
        expect(service.isEmailAllowed('user3@example.com')).toBe(true)
      })

      it('should deny emails not in the allowlist', () => {
        expect(service.isEmailAllowed('unauthorized@example.com')).toBe(false)
        expect(service.isEmailAllowed('hacker@malicious.com')).toBe(false)
      })
    })

    describe('isClientIdAllowed', () => {
      it('should allow client IDs in the allowlist', () => {
        expect(service.isClientIdAllowed('client-1')).toBe(true)
        expect(service.isClientIdAllowed('client-2')).toBe(true)
      })

      it('should deny client IDs not in the allowlist', () => {
        expect(service.isClientIdAllowed('client-3')).toBe(false)
        expect(service.isClientIdAllowed('unauthorized')).toBe(false)
      })
    })

    describe('counts', () => {
      it('should return correct count of allowed emails', () => {
        expect(service.getAllowedEmailsCount()).toBe(3)
      })

      it('should return correct count of allowed client IDs', () => {
        expect(service.getAllowedClientIdsCount()).toBe(2)
      })
    })
  })

  describe('without allowlist configured', () => {
    beforeEach(async () => {
      const module: TestingModule = await Test.createTestingModule({
        providers: [
          AllowlistService,
          {
            provide: ConfigService,
            useValue: {
              get: (key: string, defaultValue?: string) => defaultValue || '',
            },
          },
        ],
      }).compile()

      service = module.get<AllowlistService>(AllowlistService)
    })

    it('should deny all emails when allowlist is empty', () => {
      expect(service.isEmailAllowed('any@example.com')).toBe(false)
    })

    it('should deny all client IDs when allowlist is empty', () => {
      expect(service.isClientIdAllowed('any-client')).toBe(false)
    })

    it('should return zero counts', () => {
      expect(service.getAllowedEmailsCount()).toBe(0)
      expect(service.getAllowedClientIdsCount()).toBe(0)
    })
  })
})
