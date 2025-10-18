#!/usr/bin/env node
import 'reflect-metadata';
import express from 'express';
import { createMCPServer } from './mcp/mcp-server.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';

/**
 * MCP HTTP Server Entry Point
 *
 * This file starts the MCP server using SSE (Server-Sent Events) over HTTP.
 * It allows remote LLM clients (like Claude Desktop's "Add Custom Connector")
 * to connect to your MCP server over the network.
 *
 * Usage:
 *   Development: npm run mcp:http:dev
 *   Production: npm run mcp:http
 *
 * The server will be available at: http://localhost:3001/sse
 *
 * Configure in Claude Desktop:
 *   Settings > Connectors > Add Custom Connector
 *   URL: http://localhost:3001/sse
 */

const PORT = parseInt(process.env.PORT || '3001', 10);
const app = express();

// Enable JSON body parsing
app.use(express.json());

// CORS - Allow Claude Desktop and other clients to connect
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Create MCP server
const mcpServer = createMCPServer();

// Store transport for each connection
let transport: SSEServerTransport | null = null;

// SSE endpoint for MCP communication
app.get('/sse', async (req, res) => {
  console.log('New SSE connection from:', req.ip);

  // Create a new transport for this connection
  transport = new SSEServerTransport('/messages', res);

  // Connect the MCP server to the transport
  await mcpServer.connect(transport);
});

// Messages endpoint for client requests
app.post('/messages', async (req, res) => {
  console.log('Received message:', req.body);

  if (transport) {
    await transport.handlePostMessage(req, res);
  } else {
    res.status(400).json({ error: 'No SSE connection established' });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'MCP Timezone Server (HTTP)',
    transport: 'SSE',
    timestamp: new Date().toISOString(),
  });
});

// Root endpoint with instructions
app.get('/', (req, res) => {
  // Cloud Run always uses HTTPS externally, even if internal protocol is HTTP
  const protocol = req.get('x-forwarded-proto') || req.protocol;
  const baseUrl = protocol + '://' + req.get('host');
  res.json({
    name: 'Timezone MCP Server (HTTP)',
    version: '1.0.0',
    transport: 'SSE (Server-Sent Events)',
    endpoints: {
      sse: `${baseUrl}/sse`,
      messages: `${baseUrl}/messages`,
      health: `${baseUrl}/health`,
    },
    usage: {
      claudeDesktop: {
        instructions: 'Settings > Connectors > Add Custom Connector',
        url: `${baseUrl}/sse`,
      },
      tools: [
        'get_regions - Get all timezone regions',
        'get_cities - Get cities in a specific region',
        'get_timezone_info - Get current time in a timezone',
      ],
    },
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🌐 MCP HTTP Server running on port ${PORT}`);
  console.log(`📡 SSE endpoint: http://localhost:${PORT}/sse`);
  console.log(`📬 Messages endpoint: http://localhost:${PORT}/messages`);
  console.log(`💚 Health check: http://localhost:${PORT}/health`);
  console.log(`\n🔧 Claude Desktop configuration:`);
  console.log(`   Settings > Connectors > Add Custom Connector`);
  console.log(`   URL: http://localhost:${PORT}/sse\n`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down MCP HTTP server...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n👋 Shutting down MCP HTTP server...');
  process.exit(0);
});
