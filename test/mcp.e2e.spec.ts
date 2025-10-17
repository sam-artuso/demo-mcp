import { describe, it, expect, beforeAll } from 'vitest';
import { createMCPServer } from '../src/mcp/mcp-server';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

describe('MCP Server (e2e)', () => {
  let server: any;

  beforeAll(() => {
    server = createMCPServer();
  });

  describe('Tool Discovery', () => {
    it('should list all available tools', async () => {
      const response = await server.request(
        {
          method: 'tools/list',
          params: {},
        },
        ListToolsRequestSchema,
      );

      expect(response.tools).toBeDefined();
      expect(response.tools).toHaveLength(3);

      const toolNames = response.tools.map((tool: any) => tool.name);
      expect(toolNames).toContain('get_regions');
      expect(toolNames).toContain('get_cities');
      expect(toolNames).toContain('get_timezone_info');
    });

    it('should have correct schema for get_regions tool', async () => {
      const response = await server.request(
        {
          method: 'tools/list',
          params: {},
        },
        ListToolsRequestSchema,
      );

      const getTool = response.tools.find((t: any) => t.name === 'get_regions');
      expect(getTool).toBeDefined();
      expect(getTool.description).toContain('timezone regions');
      expect(getTool.inputSchema.type).toBe('object');
      expect(getTool.inputSchema.required).toEqual([]);
    });

    it('should have correct schema for get_cities tool', async () => {
      const response = await server.request(
        {
          method: 'tools/list',
          params: {},
        },
        ListToolsRequestSchema,
      );

      const getTool = response.tools.find((t: any) => t.name === 'get_cities');
      expect(getTool).toBeDefined();
      expect(getTool.description).toContain('cities');
      expect(getTool.inputSchema.properties.region).toBeDefined();
      expect(getTool.inputSchema.required).toContain('region');
    });

    it('should have correct schema for get_timezone_info tool', async () => {
      const response = await server.request(
        {
          method: 'tools/list',
          params: {},
        },
        ListToolsRequestSchema,
      );

      const getTool = response.tools.find((t: any) => t.name === 'get_timezone_info');
      expect(getTool).toBeDefined();
      expect(getTool.description).toContain('current date and time');
      expect(getTool.inputSchema.properties.region).toBeDefined();
      expect(getTool.inputSchema.properties.city).toBeDefined();
      expect(getTool.inputSchema.required).toContain('region');
      expect(getTool.inputSchema.required).toContain('city');
    });
  });

  describe('Tool Execution', () => {
    describe('get_regions tool', () => {
      it('should return list of regions', async () => {
        const response = await server.request(
          {
            method: 'tools/call',
            params: {
              name: 'get_regions',
              arguments: {},
            },
          },
          CallToolRequestSchema,
        );

        expect(response.content).toBeDefined();
        expect(response.content).toHaveLength(1);
        expect(response.content[0].type).toBe('text');

        const result = JSON.parse(response.content[0].text);
        expect(result.regions).toBeDefined();
        expect(Array.isArray(result.regions)).toBe(true);
        expect(result.regions.length).toBeGreaterThan(0);
        expect(result.count).toBe(result.regions.length);
        expect(result.regions).toContain('America');
        expect(result.regions).toContain('Europe');
      });
    });

    describe('get_cities tool', () => {
      it('should return cities for valid region', async () => {
        const response = await server.request(
          {
            method: 'tools/call',
            params: {
              name: 'get_cities',
              arguments: { region: 'America' },
            },
          },
          CallToolRequestSchema,
        );

        expect(response.content).toBeDefined();
        const result = JSON.parse(response.content[0].text);
        expect(result.region).toBe('America');
        expect(result.cities).toBeDefined();
        expect(Array.isArray(result.cities)).toBe(true);
        expect(result.cities.length).toBeGreaterThan(0);
        expect(result.count).toBe(result.cities.length);
        expect(result.cities).toContain('New_York');
      });

      it('should return error for invalid region', async () => {
        const response = await server.request(
          {
            method: 'tools/call',
            params: {
              name: 'get_cities',
              arguments: { region: 'InvalidRegion' },
            },
          },
          CallToolRequestSchema,
        );

        expect(response.content).toBeDefined();
        const result = JSON.parse(response.content[0].text);
        expect(result.error).toBeDefined();
        expect(result.error).toContain('Invalid region');
      });

      it('should return error when region parameter is missing', async () => {
        const response = await server.request(
          {
            method: 'tools/call',
            params: {
              name: 'get_cities',
              arguments: {},
            },
          },
          CallToolRequestSchema,
        );

        expect(response.content).toBeDefined();
        const result = JSON.parse(response.content[0].text);
        expect(result.error).toBeDefined();
        expect(result.error).toContain('Region parameter is required');
      });
    });

    describe('get_timezone_info tool', () => {
      it('should return timezone info for valid timezone', async () => {
        const response = await server.request(
          {
            method: 'tools/call',
            params: {
              name: 'get_timezone_info',
              arguments: { region: 'America', city: 'New_York' },
            },
          },
          CallToolRequestSchema,
        );

        expect(response.content).toBeDefined();
        const result = JSON.parse(response.content[0].text);
        expect(result.timezone).toBe('America/New_York');
        expect(result.datetime_local).toBeDefined();
        expect(result.datetime_utc).toBeDefined();
        expect(result.timezone_offset).toBeDefined();
        expect(result.timestamp).toBeDefined();

        // Validate ISO 8601 formats
        expect(result.datetime_local).toMatch(
          /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/,
        );
        expect(result.datetime_utc).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
        expect(result.timezone_offset).toMatch(/^[+-]\d{2}:\d{2}$/);
      });

      it('should return error for invalid timezone', async () => {
        const response = await server.request(
          {
            method: 'tools/call',
            params: {
              name: 'get_timezone_info',
              arguments: { region: 'Invalid', city: 'Invalid' },
            },
          },
          CallToolRequestSchema,
        );

        expect(response.content).toBeDefined();
        const result = JSON.parse(response.content[0].text);
        expect(result.error).toBeDefined();
      });

      it('should return error when parameters are missing', async () => {
        const response = await server.request(
          {
            method: 'tools/call',
            params: {
              name: 'get_timezone_info',
              arguments: {},
            },
          },
          CallToolRequestSchema,
        );

        expect(response.content).toBeDefined();
        const result = JSON.parse(response.content[0].text);
        expect(result.error).toBeDefined();
        expect(result.error).toContain('Region and city parameters are required');
      });
    });

    it('should return error for unknown tool', async () => {
      const response = await server.request(
        {
          method: 'tools/call',
          params: {
            name: 'unknown_tool',
            arguments: {},
          },
        },
        CallToolRequestSchema,
      );

      expect(response.content).toBeDefined();
      const result = JSON.parse(response.content[0].text);
      expect(result.error).toBeDefined();
      expect(result.error).toContain('Unknown tool');
    });
  });

  describe('MCP Server Configuration', () => {
    it('should have correct server metadata', () => {
      expect(server.serverInfo).toBeDefined();
      expect(server.serverInfo.name).toBe('timezone-mcp-server');
      expect(server.serverInfo.version).toBe('1.0.0');
    });

    it('should have tools capability enabled', () => {
      expect(server.capabilities).toBeDefined();
      expect(server.capabilities.tools).toBeDefined();
    });
  });
});
