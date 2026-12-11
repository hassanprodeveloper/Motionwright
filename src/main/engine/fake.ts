import type { EngineErrorCode, EngineEvent, EngineFailure } from '@shared/engine'
import type { Engine, EngineTurnInput, McpEndpoint } from './port'

export type FakeStep =
  /** Streams text (or thinking) word by word as `delta`s with one key, then `block-end`. */
  | { stream: string; channel?: 'text' | 'thinking'; delayMs?: number }
  /**
   * Calls a harness tool like a real engine: `tool-start` (name `mcp__<server>__<tool>`), `tool-input`,
   * then `tool-result`. A tool missing from `turn.mcp.allowedTools` gives `ok: false` "not allowed".
   */
  | { tool: string; input: unknown }
  | { fail: string; code?: EngineErrorCode; failure?: EngineFailure }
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

const cancelled: EngineEvent = { type: 'error', message: 'Cancelled', code: 'cancelled' }
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))
const untilAborted = (signal: AbortSignal): Promise<void> =>
  new Promise((resolve) => {
    if (signal.aborted) return resolve()
    signal.addEventListener('abort', () => resolve(), { once: true })
  })

let counter = 0

/**
 * Scripted engine for tests, demos and scenario evals (spec 047 AC-11). `script` may depend on the turn
 * (for example fail with `session-lost` when `engineSessionId` is set). Ends with exactly one `done` or
 * `error`; reports `cancelled` when the signal aborts; never throws. Capabilities id `fake`, resume
 * `options.resume ?? true`, images true.
 */
export const createFakeEngine = (
  script: FakeStep[] | ((turn: EngineTurnInput, index: number) => FakeStep[]),
  options: FakeEngineOptions = {},
): FakeEngine => {
  const resume = options.resume ?? true
  const turns: EngineTurnInput[] = []

  async function* toolCall(turn: EngineTurnInput, tool: string, input: unknown) {
    const id = `toolu_fake_${++counter}`
    yield { type: 'tool-start', id, name: `mcp__${turn.mcp.serverName}__${tool}` } as const
    yield { type: 'tool-input', id, input } as const
    const result = !turn.mcp.allowedTools.includes(tool)
      ? { ok: false, text: `Tool ${tool} is not allowed this turn.` }
      : options.callTool
        ? await options.callTool(turn.mcp, tool, input).catch((e: unknown) => ({
            ok: false,
            text: String(e),
          }))
        : { ok: true, text: 'ok' }
    yield { type: 'tool-result', id, ok: result.ok, text: result.text } as const
  }

  async function* runTurn(turn: EngineTurnInput): AsyncGenerator<EngineEvent> {
    const index = turns.push(turn) - 1
    const steps = typeof script === 'function' ? script(turn, index) : script
    for (const step of steps) {
      if (turn.signal.aborted) return yield cancelled
      if ('stream' in step) {
        const key = `fake-${++counter}:0`
        for (const word of step.stream.split(/(?<= )/)) {
          if (turn.signal.aborted) break
          yield { type: 'delta', channel: step.channel ?? 'text', key, text: word }
          if (step.delayMs) await sleep(step.delayMs)
        }
        yield { type: 'block-end', key }
      } else if ('tool' in step) yield* toolCall(turn, step.tool, step.input)
      else if ('retry' in step) yield { type: 'retry', ...step.retry }
      else if ('fail' in step)
        return yield {
          type: 'error',
          message: step.fail,
          code: step.code ?? 'failed',
          ...(step.failure ? { failure: step.failure } : {}),
        }
      else await untilAborted(turn.signal)
    }
    if (turn.signal.aborted) return yield cancelled
    if (!resume) return yield { type: 'done', ...(options.usage && { usage: options.usage }) }
    yield {
      type: 'done',
      engineSessionId:
        options.engineSessionId ??
        turn.engineSessionId ??
        turn.newEngineSessionId ??
        'fake-session',
      ...(options.usage && { usage: options.usage }),
    }
  }

  return {
    capabilities: { id: 'fake', label: 'Fake engine', resume, images: true },
    runTurn,
    turns,
  }
}
