import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { TimezoneService } from '../timezone/timezone.service.js';

/**
 * Creates and configures an MCP server for timezone operations.
 * The server exposes three tools that LLMs can discover and use:
 * - get_regions: Get all available timezone regions
 * - get_cities: Get cities in a specific region
 * - get_timezone_info: Get current time in a specific timezone
 */
export function createMCPServer() {
  const timezoneService = new TimezoneService();

  // Create MCP Server
  const server = new Server(
    {
      name: 'timezone-mcp-server',
      version: '1.0.0',
    },
    {
      capabilities: {
        tools: {},
      },
    },
  );

  // Tool 1: Get all timezone regions
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: [
        {
          name: 'get_regions',
          description: 'Get a list of all available timezone regions (e.g., America, Europe, Asia)',
          inputSchema: {
            type: 'object',
            properties: {},
            required: [],
          },
        },
        {
          name: 'get_cities',
          description: 'Get all cities/locations available in a specific timezone region',
          inputSchema: {
            type: 'object',
            properties: {
              region: {
                type: 'string',
                description: 'Timezone region name (e.g., America, Europe, Asia)',
              },
            },
            required: ['region'],
          },
        },
        {
          name: 'get_timezone_info',
          description:
            'Get the current date and time in a specific timezone with ISO 8601 formatted timestamps',
          inputSchema: {
            type: 'object',
            properties: {
              region: {
                type: 'string',
                description: 'Timezone region (e.g., America, Europe, Asia)',
              },
              city: {
                type: 'string',
                description: 'City or location name (e.g., New_York, London, Tokyo)',
              },
            },
            required: ['region', 'city'],
          },
        },
      ],
    };
  });

  // Tool execution handler
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
      switch (name) {
        case 'get_regions': {
          const regions = timezoneService.getRegions();
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  regions,
                  count: regions.length,
                }),
              },
            ],
          };
        }

        case 'get_cities': {
          const { region } = args as { region: string };
          if (!region) {
            throw new Error('Region parameter is required');
          }

          const cities = timezoneService.getCitiesInRegion(region);
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  region,
                  cities,
                  count: cities.length,
                }),
              },
            ],
          };
        }

        case 'get_timezone_info': {
          const { region, city } = args as { region: string; city: string };
          if (!region || !city) {
            throw new Error('Region and city parameters are required');
          }

          const timezone = `${region}/${city}`;
          const timeInfo = timezoneService.getTimeInTimezone(timezone);
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(timeInfo),
              },
            ],
          };
        }

        default:
          throw new Error(`Unknown tool: ${name}`);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ error: errorMessage }),
          },
        ],
        isError: true,
      };
    }
  });

  return server;
}

/**
 * Starts the MCP server with stdio transport.
 * This allows the server to communicate with MCP clients (like Claude Desktop)
 * via standard input/output using JSON-RPC protocol.
 */
export async function startMCPServer() {
  const server = createMCPServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);

  console.error('MCP Timezone Server running on stdio');
}
