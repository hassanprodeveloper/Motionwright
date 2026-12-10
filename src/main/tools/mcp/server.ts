import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { createServer } from 'node:http'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import type { Tool } from '@modelcontextprotocol/sdk/types.js'
import type { Session } from '@shared/sessions'
import { MCP_SERVER_NAME } from '@shared/tools/platform'
import type { ToolServer } from '../../harness/ports'
import type { ToolCatalog } from '../catalog'
import type { Registry } from '../registry'
import type { ToolContext } from '../types'
import { buildMcpServer, listingOf } from './server-mcp'
import type { TurnTools } from './server-mcp'
import { SessionGoneError } from './tool-context'

/**
 * In-process HTTP MCP server for the harness tools (spec 048, ADR 0011/0021). One server, one URL per
 * turn (`/mcp/<random id>`, never the turnId), listening on 127.0.0.1 only, stateless JSON responses (as the old
 * `agent/mcp-server.ts`), built on the low-level `Server` of @modelcontextprotocol/sdk so the harness
 * controls schemas (`z.toJSONSchema`) and errors.
 */
export type ToolServerDeps = {
  registry: Registry
  catalog: ToolCatalog
  /** W4's `SessionAccess.loadSession`; called once at `openTurn` to fix the listing. Undefined → deleted. */
  loadSession: (sessionId: string) => Promise<Session | undefined>
  /** A fresh ToolContext per call, with the latest session; production uses `createContextFactory`. */
  contextFor: (sessionId: string, turnId: string, signal: AbortSignal) => Promise<ToolContext>
}

export type HarnessToolServer = ToolServer & {
  /** Stops listening and drops every open turn. */
  close: () => Promise<void>
}

type OpenTurn = { tools: TurnTools; listing: Tool[]; token: Buffer; stop: () => void }

/** Largest request body the server reads (security review L1). */
export const MAX_BODY_BYTES = 1_000_000

class BodyTooLargeError extends Error {}

const readBody = async (req: IncomingMessage): Promise<unknown> => {
  const chunks: Buffer[] = []
  let size = 0
  for await (const c of req) {
    size += (c as Buffer).length
    if (size > MAX_BODY_BYTES) throw new BodyTooLargeError()
    chunks.push(c as Buffer)
  }
  const text = Buffer.concat(chunks).toString('utf8')
  return text ? JSON.parse(text) : undefined
}

const authorized = (header: string | undefined, token: Buffer): boolean => {
  const given = Buffer.from(header?.replace(/^Bearer /, '') ?? '')
  return given.length === token.length && timingSafeEqual(given, token)
}

/** Core (discovery included) + live loaded tools, sorted; unknown or tombstoned loaded names dropped. */
const allowedFor = (catalog: ToolCatalog, session: Session): string[] =>
  [
    ...new Set([
      ...catalog.core().map((m) => m.name),
      ...session.state.loadedTools.filter((n) => catalog.get(n) !== undefined),
    ]),
  ].sort()

/**
 * `openTurn(sessionId, turnId, signal)` returns `{ serverName: 'motionwright', url, token, allowedTools, close }`:
 * a random 24-byte hex token; `allowedTools` = core (discovery included) + `state.loadedTools` that are
 * live, sorted by name, fixed for the turn. Requests need `Authorization: Bearer <token>` (401), an open
 * turn (404). `tools/list` answers exactly `allowedTools`; `tools/call` goes through `dispatch`.
 * `openTurn` on a deleted session rejects with SessionGoneError. When the turn's signal aborts or
 * `close()` runs, the turn is dropped and in-flight calls see an aborted signal.
 */
export async function createToolServer(deps: ToolServerDeps): Promise<HarnessToolServer> {
  const turns = new Map<string, OpenTurn>()

  const handle = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const id = /^\/mcp\/([\w-]+)$/.exec(req.url ?? '')?.[1]
    const turn = id ? turns.get(id) : undefined
    if (!turn) return void res.writeHead(404).end()
    if (!authorized(req.headers.authorization, turn.token)) return void res.writeHead(401).end()
    const server = buildMcpServer(turn.tools, turn.listing)
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    })
    res.on('close', () => void transport.close().then(() => server.close()))
    await server.connect(transport)
    const body = req.method === 'POST' ? await readBody(req) : undefined
    await transport.handleRequest(req, res, body)
  }

  const http = createServer((req, res) => {
    handle(req, res).catch((e: unknown) => {
      if (!res.headersSent) res.writeHead(e instanceof BodyTooLargeError ? 413 : 500).end()
    })
  })
  await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve))
  const address = http.address()
  const port = typeof address === 'object' && address ? address.port : 0

  const openTurn: ToolServer['openTurn'] = async (sessionId, turnId, signal) => {
    const session = await deps.loadSession(sessionId)
    if (!session) throw new SessionGoneError(sessionId)
    const id = randomUUID()
    const token = randomBytes(24).toString('hex')
    const calls = new AbortController()
    const stop = (): void => {
      turns.delete(id)
      calls.abort()
    }
    const allowedTools = allowedFor(deps.catalog, session)
    const tools: TurnTools = {
      registry: deps.registry,
      catalog: deps.catalog,
      allowedTools,
      context: () => deps.contextFor(sessionId, turnId, calls.signal),
    }
    turns.set(id, {
      tools,
      listing: listingOf(deps.registry, allowedTools),
      token: Buffer.from(token),
      stop,
    })
    if (signal.aborted) stop()
    else signal.addEventListener('abort', stop, { once: true })
    return {
      serverName: MCP_SERVER_NAME,
      url: `http://127.0.0.1:${port}/mcp/${id}`,
      token,
      allowedTools,
      close: async () => {
        signal.removeEventListener('abort', stop)
        stop()
      },
    }
  }

  return {
    openTurn,
    close: () =>
      new Promise<void>((resolve) => {
        for (const t of [...turns.values()]) t.stop()
        http.close(() => resolve())
        http.closeAllConnections()
      }),
  }
}
