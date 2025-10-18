# Local testing with MCP inspector

This guide explains how to test your MCP server locally using the official MCP
inspector tool in both STDIO and streamable HTTP modes.

## What is MCP inspector?

[MCP inspector](https://github.com/modelcontextprotocol/inspector) is an official
debugging tool that provides a web UI for testing MCP servers.

## Testing modes

Your MCP server supports two transport modes:
- **STDIO** - Standard input/output for local subprocess communication.
- **Streamable HTTP** - HTTP-based transport for remote connections.

---

## Testing STDIO Mode

STDIO mode is used for local subprocess communication, ideal for Claude Desktop
configuration and local development.

```bash
pnpm build
pnpm run mcp-inspector:stdio
```

You don't need to launch the application separately. The MCP inspector will
launch the application as a subprocess and pass down the `MCP_TRANSPORT`
environment variable.

The inspector will automatically open your browser to `http://localhost:6274`.

Click "Connect" and, upon successful connection, "List Tools".

**Note:** STDIO mode needs the `MCP_TRANSPORT` environment variable set
to `stdio`.

**Note:** Using watch mode in stdio mode could be problematic because it pollutes
the stdout of the app.

---

## Testing Streamable HTTP Mode

Streamable HTTP mode is used for remote connections and is ideal for Claude
Desktop's "Add Custom Connector" feature.

In this mode, you do need to launch the application separately.

```bash
pnpm dev
pnpm run mcp-inspector:http
```

The inspector will automatically open your browser to `http://localhost:6274`.

Click "Connect" and, upon successful connection, "List Tools".
