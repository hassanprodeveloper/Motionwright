import type { McpEndpoint } from '../port'
import { notImplemented } from '../../harness/not-implemented'

/** The JSON written to `--mcp-config`: one HTTP server with a bearer token valid for this turn. */
export type McpConfigFile = {
  mcpServers: Record<string, { type: 'http'; url: string; headers: { Authorization: string } }>
}

/** Builds the `--mcp-config` file content from the turn's endpoint (spec 047 AC-4). */
export const buildMcpConfig: (endpoint: McpEndpoint) => McpConfigFile = () =>
  notImplemented('claude-cli buildMcpConfig')
