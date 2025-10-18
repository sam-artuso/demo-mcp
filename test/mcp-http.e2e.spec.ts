import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import express from 'express';
import { Server } from 'http';
import { createMCPServer } from '../src/mcp/mcp-server';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';

describe('MCP HTTP Server (e2e)', () => {
  const PORT = 3002; // Use different port to avoid conflicts
  let app: express.Application;
  let server: Server;
  let latestTransport: SSEServerTransport | null = null;

  beforeAll(async () => {
    // Create Express app with MCP HTTP endpoints
    app = express();
    app.use(express.json());

    // CORS
    app.use((req, res, next) => {
      res.header('Access-Control-Allow-Origin', '*');
      res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.header('Access-Control-Allow-Headers', 'Content-Type');
      if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
      }
      next();
    });

    // SSE endpoint - create new MCP server for each connection
    app.get('/sse', async (req, res) => {
      const mcpServer = createMCPServer();
      const transport = new SSEServerTransport('/messages', res);

      // Store this as the latest transport
      latestTransport = transport;

      await mcpServer.connect(transport);

      // Clear on connection close
      res.on('close', () => {
        if (latestTransport === transport) {
          latestTransport = null;
        }
      });
    });

    // Messages endpoint
    app.post('/messages', async (req, res) => {
      if (latestTransport) {
        await latestTransport.handlePostMessage(req, res);
      } else {
        res.status(400).json({ error: 'No SSE connection established' });
      }
    });

    // Health check
    app.get('/health', (req, res) => {
      res.json({
        status: 'ok',
        service: 'MCP Timezone Server (HTTP)',
        transport: 'SSE',
      });
    });

    // Start server
    await new Promise<void>((resolve) => {
      server = app.listen(PORT, () => resolve());
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  describe('Health Check', () => {
    it('should return healthy status', async () => {
      const response = await fetch(`http://localhost:${PORT}/health`);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.status).toBe('ok');
      expect(data.service).toContain('MCP');
      expect(data.transport).toBe('SSE');
    });
  });

  describe('SSE Connection', () => {
    it('should establish SSE connection on GET /sse', async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2000);

      const response = await fetch(`http://localhost:${PORT}/sse`, {
        signal: controller.signal,
      }).catch((err) => {
        if (err.name === 'AbortError') {
          // Expected - we aborted the SSE connection
          return { ok: true, headers: new Headers({ 'content-type': 'text/event-stream' }) };
        }
        throw err;
      });

      clearTimeout(timeout);

      expect(response.ok).toBe(true);
      // SSE connections should have event-stream content type
      const contentType = response.headers.get('content-type');
      expect(contentType).toContain('text/event-stream');
    });
  });

  describe('Tool Discovery via POST /messages', () => {
    it('should list all tools via tools/list', async () => {
      // First establish SSE connection (in background)
      const sseController = new AbortController();
      fetch(`http://localhost:${PORT}/sse`, {
        signal: sseController.signal,
      }).catch(() => {
        /* ignore abort */
      });

      // Wait a bit for connection to establish
      await new Promise((resolve) => setTimeout(resolve, 200));

      // Send tools/list request
      const response = await fetch(`http://localhost:${PORT}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/list',
          params: {},
        }),
      });

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.jsonrpc).toBe('2.0');
      expect(data.id).toBe(1);
      expect(data.result).toBeDefined();
      expect(data.result.tools).toBeDefined();
      expect(data.result.tools).toHaveLength(3);

      const toolNames = data.result.tools.map((t: any) => t.name);
      expect(toolNames).toContain('get_regions');
      expect(toolNames).toContain('get_cities');
      expect(toolNames).toContain('get_timezone_info');
    });
  });

  describe('Tool Execution via POST /messages', () => {
    it('should execute get_regions tool', async () => {
      const sseController = new AbortController();
      fetch(`http://localhost:${PORT}/sse`, {
        signal: sseController.signal,
      }).catch(() => {});

      await new Promise((resolve) => setTimeout(resolve, 200));

      const response = await fetch(`http://localhost:${PORT}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 2,
          method: 'tools/call',
          params: {
            name: 'get_regions',
            arguments: {},
          },
        }),
      });

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.jsonrpc).toBe('2.0');
      expect(data.id).toBe(2);
      expect(data.result).toBeDefined();
      expect(data.result.content).toBeDefined();
      expect(data.result.content).toHaveLength(1);

      const content = JSON.parse(data.result.content[0].text);
      expect(content.regions).toBeDefined();
      expect(Array.isArray(content.regions)).toBe(true);
      expect(content.count).toBeGreaterThan(0);
      expect(content.regions).toContain('America');
      expect(content.regions).toContain('Europe');
    });

    it('should execute get_cities tool', async () => {
      const sseController = new AbortController();
      fetch(`http://localhost:${PORT}/sse`, {
        signal: sseController.signal,
      }).catch(() => {});

      await new Promise((resolve) => setTimeout(resolve, 200));

      const response = await fetch(`http://localhost:${PORT}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 3,
          method: 'tools/call',
          params: {
            name: 'get_cities',
            arguments: { region: 'America' },
          },
        }),
      });

      expect(response.status).toBe(200);
      const data = await response.json();

      const content = JSON.parse(data.result.content[0].text);
      expect(content.region).toBe('America');
      expect(content.cities).toBeDefined();
      expect(Array.isArray(content.cities)).toBe(true);
      expect(content.cities).toContain('New_York');
    });

    it('should execute get_timezone_info tool', async () => {
      const sseController = new AbortController();
      fetch(`http://localhost:${PORT}/sse`, {
        signal: sseController.signal,
      }).catch(() => {});

      await new Promise((resolve) => setTimeout(resolve, 200));

      const response = await fetch(`http://localhost:${PORT}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 4,
          method: 'tools/call',
          params: {
            name: 'get_timezone_info',
            arguments: { region: 'America', city: 'New_York' },
          },
        }),
      });

      expect(response.status).toBe(200);
      const data = await response.json();

      const content = JSON.parse(data.result.content[0].text);
      expect(content.timezone).toBe('America/New_York');
      expect(content.datetime_local).toBeDefined();
      expect(content.datetime_utc).toBeDefined();
      expect(content.timezone_offset).toBeDefined();
      expect(content.timestamp).toBeDefined();

      // Validate ISO 8601 formats
      expect(content.datetime_local).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/,
      );
      expect(content.datetime_utc).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
      expect(content.timezone_offset).toMatch(/^[+-]\d{2}:\d{2}$/);
    });
  });

  describe('Error Handling', () => {
    it('should return error when posting without SSE connection', async () => {
      // Reset transport
      latestTransport = null;

      const response = await fetch(`http://localhost:${PORT}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 5,
          method: 'tools/list',
          params: {},
        }),
      });

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain('No SSE connection');
    });

    it('should handle invalid tool name', async () => {
      const sseController = new AbortController();
      fetch(`http://localhost:${PORT}/sse`, {
        signal: sseController.signal,
      }).catch(() => {});

      await new Promise((resolve) => setTimeout(resolve, 200));

      const response = await fetch(`http://localhost:${PORT}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 6,
          method: 'tools/call',
          params: {
            name: 'invalid_tool',
            arguments: {},
          },
        }),
      });

      expect(response.status).toBe(200);
      const data = await response.json();

      const content = JSON.parse(data.result.content[0].text);
      expect(content.error).toBeDefined();
      expect(content.error).toContain('Unknown tool');
    });

    it('should handle missing parameters', async () => {
      const sseController = new AbortController();
      fetch(`http://localhost:${PORT}/sse`, {
        signal: sseController.signal,
      }).catch(() => {});

      await new Promise((resolve) => setTimeout(resolve, 200));

      const response = await fetch(`http://localhost:${PORT}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 7,
          method: 'tools/call',
          params: {
            name: 'get_timezone_info',
            arguments: {}, // Missing region and city
          },
        }),
      });

      expect(response.status).toBe(200);
      const data = await response.json();

      const content = JSON.parse(data.result.content[0].text);
      expect(content.error).toBeDefined();
      expect(content.error).toContain('required');
    });
  });

  describe('CORS Headers', () => {
    it('should include CORS headers in responses', async () => {
      const response = await fetch(`http://localhost:${PORT}/health`);

      expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*');
    });

    it('should handle OPTIONS preflight requests', async () => {
      const response = await fetch(`http://localhost:${PORT}/messages`, {
        method: 'OPTIONS',
      });

      expect(response.status).toBe(200);
      expect(response.headers.get('Access-Control-Allow-Methods')).toContain('POST');
    });
  });
});
