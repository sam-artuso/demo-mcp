#!/usr/bin/env node
import 'reflect-metadata';
import { startMCPServer } from './mcp/mcp-server.js';

/**
 * MCP Server Entry Point
 *
 * This file starts the MCP (Model Context Protocol) server using stdio transport.
 * It allows LLMs like Claude Desktop to discover and use timezone tools via JSON-RPC.
 *
 * Usage:
 *   Development: npm run mcp:dev
 *   Production: npm run mcp:start
 *
 * The server communicates via stdin/stdout, so all logging goes to stderr.
 */

startMCPServer().catch((error) => {
  console.error('Failed to start MCP server:', error);
  process.exit(1);
});
