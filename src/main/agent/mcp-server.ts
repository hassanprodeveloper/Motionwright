import { randomBytes, randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import type { IncomingMessage, Server } from 'node:http'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { z } from 'zod'
import { agentTools, toolsForScope } from '@shared/agent-tools'
import type { ToolName, ToolScope } from '@shared/agent-tools'
import type { ToolHost } from './port'
import { TOOL_DESCRIPTIONS } from './tool-descriptions'

export const MCP_SERVER_NAME = 'motionwright'

export type McpBridge = {
  /** Registers a turn's tool host; returns the turn's URL and a function that removes it. */
  register: (
    host: ToolHost,
    scope?: ToolScope,
  ) => { url: string; token: string; unregister: () => void }
  close: () => Promise<void>
}

/** update_settings is advertised loosely so a forbidden key reaches the tool layer, which explains why it is locked. */
const shapeOf = (name: ToolName): z.ZodRawShape =>
  name === 'update_settings'
    ? {
        patch: z.looseObject({
          description: z.string().optional(),
          style: z.string().nullable().optional(),
          voice: z.string().nullable().optional(),
          music: z.string().nullable().optional(),
          captions: z.boolean().optional(),
          brandKitId: z.string().nullable().optional(),
        }),
      }
    : (agentTools[name] as unknown as z.ZodObject).shape

const readBody = async (req: IncomingMessage): Promise<unknown> => {
  const chunks: Buffer[] = []
  for await (const c of req) chunks.push(c as Buffer)
  const text = Buffer.concat(chunks).toString('utf8')
  return text ? JSON.parse(text) : undefined
}

export function buildServer(host: ToolHost, scope: ToolScope = 'generation'): McpServer {
  const server = new McpServer({ name: MCP_SERVER_NAME, version: '1.0.0' })
  for (const name of toolsForScope(scope))
    server.registerTool(
      name,
      { description: TOOL_DESCRIPTIONS[name], inputSchema: shapeOf(name) },
      async (args) => {
        const r = await host.call(name, args)
        return {
          content: [{ type: 'text' as const, text: r.ok ? r.message : r.error }],
          isError: !r.ok,
        }
      },
    )
  return server
}

/**
 * Local MCP server that exposes the app tools to the Claude CLI (ADR 0011). It listens on 127.0.0.1 only,
 * needs a random token per turn, and each turn's URL routes to that turn's tool host.
 */
export async function createMcpBridge(): Promise<McpBridge> {
  const turns = new Map<string, { host: ToolHost; token: string; scope: ToolScope }>()
  const http: Server = createServer((req, res) => {
    void (async () => {
      const turnId = /^\/mcp\/([\w-]+)$/.exec(req.url ?? '')?.[1]
      const turn = turnId ? turns.get(turnId) : undefined
      if (!turn || req.headers.authorization !== `Bearer ${turn.token}`) {
        res.writeHead(turn ? 401 : 404).end()
        return
      }
      const server = buildServer(turn.host, turn.scope)
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true,
      })
      res.on('close', () => void transport.close().then(() => server.close()))
      await server.connect(transport)
      await transport.handleRequest(
        req,
        res,
        req.method === 'POST' ? await readBody(req) : undefined,
      )
    })().catch(() => res.headersSent || res.writeHead(500).end())
  })
  await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve))
  const address = http.address()
  const port = typeof address === 'object' && address ? address.port : 0

  return {
    register: (host, scope = 'generation') => {
      const turnId = randomUUID()
      const token = randomBytes(24).toString('hex')
      turns.set(turnId, { host, token, scope })
      return {
        url: `http://127.0.0.1:${port}/mcp/${turnId}`,
        token,
        unregister: () => void turns.delete(turnId),
      }
    },
    close: () =>
      new Promise((resolve) => {
        http.close(() => resolve())
        http.closeAllConnections()
      }),
  }
}
