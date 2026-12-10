import type { McpEndpoint } from '../port'

/** The JSON written to `--mcp-config`: one HTTP server with a bearer token valid for this turn. */
export type McpConfigFile = {
  mcpServers: Record<string, { type: 'http'; url: string; headers: { Authorization: string } }>
}

/** Builds the `--mcp-config` file content from the turn's endpoint (spec 047 AC-4). */
export const buildMcpConfig = (endpoint: McpEndpoint): McpConfigFile => ({
  mcpServers: {
    [endpoint.serverName]: {
      type: 'http',
      url: endpoint.url,
      headers: { Authorization: `Bearer ${endpoint.token}` },
    },
  },
})
