import type { EngineCapabilities, EngineEvent } from '@shared/engine'
import type { ImageMime } from '@shared/attachments'

/** An image the model sees: bytes as base64, already within the model limits. */
export type ModelImage = { mime: ImageMime; base64: string }

/** Where the engine reaches the harness tools for this turn (ADR 0020, 0021). */
export type McpEndpoint = {
  /** Server name the engine prefixes tool names with, `motionwright`. */
  serverName: string
  url: string
  /** Bearer token valid for this turn only. */
  token: string
  /** Tool names (without prefix) the engine may call this turn: core + discovery + loaded. */
  allowedTools: string[]
}

export type EngineTurnInput = {
  /** The user's message, or a `<background-result>` message on auto-resume. */
  prompt: string
  images?: ModelImage[]
  /** Fixed for the life of the session (cache-safe): harness rules + pack list. */
  systemPrompt: string
  /** Bearings built from `session.json` every turn: brief, brand kit, plan, notes, loaded tools. */
  bearings: string
  /**
   * Earlier chat, only when the engine cannot continue its own session (lost, or a different engine):
   * the newest turns that fit `TRANSCRIPT_MAX`, so the agent keeps the session's context.
   */
  transcript?: string
  /** Continue this engine session (chat context lives in the engine). */
  engineSessionId?: string
  /**
   * Start a new engine session under this id (harness-chosen, saved before the turn runs) so a cancelled or
   * failed first turn still leaves a session to continue. Ignored when `engineSessionId` is set.
   */
  newEngineSessionId?: string
  /** The session folder; stays the same so the engine can resume. */
  workingDir: string
  mcp: McpEndpoint
  signal: AbortSignal
}

/**
 * Capability (ADR 0003, 0020): runs one turn. Every adapter ends a turn with exactly one `done` or `error`,
 * stops promptly when the signal aborts, and never throws.
 */
export type Engine = {
  capabilities: EngineCapabilities
  runTurn: (turn: EngineTurnInput) => AsyncIterable<EngineEvent>
}
