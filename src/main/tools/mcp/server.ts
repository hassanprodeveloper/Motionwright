import type { Session } from '@shared/sessions'
import { notImplemented } from '../../harness/not-implemented'
import type { ToolServer } from '../../harness/ports'
import type { ToolCatalog } from '../catalog'
import type { Registry } from '../registry'
import type { ToolContext } from '../types'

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

/**
 * `openTurn(sessionId, turnId, signal)` returns `{ serverName: 'motionwright', url, token, allowedTools, close }`:
 * a random 24-byte hex token; `allowedTools` = core (discovery included) + `state.loadedTools` that are
 * live, sorted by name, fixed for the turn. Requests need `Authorization: Bearer <token>` (401), an open
 * turn (404). `tools/list` answers exactly `allowedTools` with description (deprecated ones start with
 * "Deprecated, use X.") and JSON Schema input. `tools/call` of a listed name → `dispatch` → `toMcpResult`;
 * a name not listed this turn → error result (tombstone/unknown text from dispatch, otherwise fix "call it
 * with tools_run"). `openTurn` on a deleted session rejects with SessionGoneError; a call whose
 * `contextFor` rejects with it answers `error: SESSION_GONE`. When the turn's signal aborts or `close()` runs, the turn is dropped and in-flight
 * calls see an aborted signal.
 */
export async function createToolServer(deps: ToolServerDeps): Promise<HarnessToolServer> {
  void deps
  return notImplemented('createToolServer')
}
