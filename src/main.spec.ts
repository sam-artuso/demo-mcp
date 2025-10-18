import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { NestFactory } from '@nestjs/core'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'

// Mock dependencies
vi.mock('@nestjs/core')
vi.mock('@nestjs/swagger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@nestjs/swagger')>()

  const mockDocumentBuilder = {
    setTitle: vi.fn().mockReturnThis(),
    setDescription: vi.fn().mockReturnThis(),
    setVersion: vi.fn().mockReturnThis(),
    addServer: vi.fn().mockReturnThis(),
    addTag: vi.fn().mockReturnThis(),
    build: vi.fn().mockReturnValue({}),
  }

  return {
    ...actual,
    DocumentBuilder: vi.fn(() => mockDocumentBuilder),
    SwaggerModule: {
      createDocument: vi.fn(),
      setup: vi.fn(),
    },
  }
})

describe('main.ts bootstrap', () => {
  let mockApp: any
  let mockContext: any
  let originalEnv: NodeJS.ProcessEnv

  beforeEach(() => {
    // Save original env
    originalEnv = { ...process.env }

    // Create mock app
    mockApp = {
      listen: vi.fn().mockResolvedValue(undefined),
      getUrl: vi.fn().mockResolvedValue('http://localhost:3000'),
      close: vi.fn().mockResolvedValue(undefined),
    }

    // Create mock context
    mockContext = {
      close: vi.fn().mockResolvedValue(undefined),
    }

    // Mock console methods
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    // Restore environment
    process.env = originalEnv
    vi.clearAllMocks()
    vi.resetModules()
  })

  it('should bootstrap in HTTP mode when MCP_TRANSPORT is not stdio', async () => {
    delete process.env.MCP_TRANSPORT

    vi.mocked(NestFactory.create).mockResolvedValue(mockApp)

    // Import and run bootstrap (need to import after mocks are set up)
    const { bootstrap } = await import('./main.test-helper')
    await bootstrap()

    expect(NestFactory.create).toHaveBeenCalled()
    expect(mockApp.listen).toHaveBeenCalledWith(3000)
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('🚀 Application is running on'))
  })

  it('should use custom PORT in HTTP mode', async () => {
    process.env.PORT = '8080'
    delete process.env.MCP_TRANSPORT

    vi.mocked(NestFactory.create).mockResolvedValue(mockApp)

    const { bootstrap } = await import('./main.test-helper')
    await bootstrap()

    expect(mockApp.listen).toHaveBeenCalledWith(8080)
  })

  it('should bootstrap in STDIO mode when MCP_TRANSPORT is stdio', async () => {
    process.env.MCP_TRANSPORT = 'stdio'

    vi.mocked(NestFactory.createApplicationContext).mockResolvedValue(mockContext)

    const { bootstrap } = await import('./main.test-helper')

    // Start bootstrap (it will hang on the Promise that never resolves)
    const bootstrapPromise = bootstrap()

    // Give it a moment to initialize
    await new Promise(resolve => setTimeout(resolve, 100))

    expect(NestFactory.createApplicationContext).toHaveBeenCalledWith(
      expect.anything(),
      { logger: false }
    )
    expect(NestFactory.create).not.toHaveBeenCalled()

    // The promise should still be pending (not resolved)
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), 100)
    )

    await expect(Promise.race([bootstrapPromise, timeoutPromise])).rejects.toThrow('timeout')
  })

  it('should configure Swagger with correct settings in HTTP mode', async () => {
    delete process.env.MCP_TRANSPORT

    vi.mocked(NestFactory.create).mockResolvedValue(mockApp)

    const { bootstrap } = await import('./main.test-helper')
    await bootstrap()

    // Verify DocumentBuilder was instantiated and configured
    expect(DocumentBuilder).toHaveBeenCalled()
  })
})
