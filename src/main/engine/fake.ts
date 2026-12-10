import type { EngineErrorCode } from '@shared/engine'
import type { Engine, EngineTurnInput, McpEndpoint } from './port'
import { notImplemented } from '../harness/not-implemented'

export type FakeStep =
  /** Streams text (or thinking) word by word as `delta`s with one key, then `block-end`. */
  | { stream: string; channel?: 'text' | 'thinking'; delayMs?: number }
  /**
   * Calls a harness tool like a real engine: `tool-start` (name `mcp__<server>__<tool>`), `tool-input`,
   * then `tool-result`. A tool missing from `turn.mcp.allowedTools` gives `ok: false` "not allowed".
   */
  | { tool: string; input: unknown }
  | { fail: string; code?: EngineErrorCode }
  | { retry: { attempt: number; max: number } }
  /** Waits until the turn's signal aborts. */
  | { hang: true }

export type FakeToolCall = (
  mcp: McpEndpoint,
  tool: string,
  input: unknown,
) => Promise<{ ok: boolean; text: string }>

export type FakeEngineOptions = {
  /**
   * Engine session id reported in `done`. Default: the turn's `engineSessionId`, else its
   * `newEngineSessionId`, else `fake-session` (like the CLI, which keeps the id it was given).
   */
  engineSessionId?: string
  /** `capabilities.resume`; default true. When false, `done` carries no engine session id. */
  resume?: boolean
  /** Reaches the harness tools; defaults to `{ ok: true, text: 'ok' }` without a call. */
  callTool?: FakeToolCall
  usage?: { inputTokens?: number; outputTokens?: number; cachedTokens?: number }
}

export type FakeEngine = Engine & {
  /** Every turn input the engine received, in order (tests assert prompt, bearings, system prompt). */
  turns: EngineTurnInput[]
}

/**
 * Scripted engine for tests, demos and scenario evals (spec 047 AC-11). `script` may depend on the turn
 * (for example fail with `session-lost` when `engineSessionId` is set). Ends with exactly one `done` or
 * `error`; reports `cancelled` when the signal aborts; never throws. Capabilities id `fake`, resume
 * `options.resume ?? true`, images true.
 */
export const createFakeEngine: (
  script: FakeStep[] | ((turn: EngineTurnInput, index: number) => FakeStep[]),
  options?: FakeEngineOptions,
) => FakeEngine = () => notImplemented('createFakeEngine')
