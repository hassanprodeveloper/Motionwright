import type { Agent, AgentEvent, AgentTurn } from './port'

export type FakeStep =
  | { say: string }
  /** Streams text (or thinking) in small pieces, like the real CLI with partial messages. */
  | { stream: string; channel?: 'text' | 'thinking'; delayMs?: number }
  /** `trace` also reports tool-start, tool-input and tool-result events, like the real CLI. */
  | { tool: string; input: unknown; trace?: boolean }
  | { fail: string; code?: Extract<AgentEvent, { type: 'error' }>['code'] }
  | { hang: true }

let counter = 0

/** Scripted agent for tests and demos. It calls tools through the host exactly like a real agent would. */
export function createFakeAgent(
  script: FakeStep[] | ((turn: AgentTurn) => FakeStep[]),
  sessionId = 'fake-session',
): Agent {
  return {
    async *runTurn(turn) {
      const steps = typeof script === 'function' ? script(turn) : script
      for (const step of steps) {
        if (turn.signal.aborted)
          return yield { type: 'error', message: 'Cancelled', code: 'cancelled' }
        if ('say' in step) yield { type: 'text', text: step.say }
        else if ('stream' in step) {
          const key = `fake-${++counter}:0`
          const words = step.stream.split(/(?<= )/)
          for (const w of words) {
            if (turn.signal.aborted) break
            yield { type: 'delta', channel: step.channel ?? 'text', key, text: w }
            if (step.delayMs) await new Promise((r) => setTimeout(r, step.delayMs))
          }
          yield { type: 'block-end', key }
        } else if ('tool' in step) {
          const id = `toolu_fake_${++counter}`
          if (step.trace) {
            yield { type: 'tool-start', id, name: `mcp__motionwright__${step.tool}` }
            yield { type: 'tool-input', id, input: step.input }
          }
          const r = await turn.tools.call(step.tool, step.input)
          if (step.trace)
            yield { type: 'tool-result', id, ok: r.ok, text: r.ok ? r.message : r.error }
        } else if ('fail' in step)
          return yield { type: 'error', message: step.fail, code: step.code ?? 'failed' }
        else
          await new Promise<void>((resolve) =>
            turn.signal.addEventListener('abort', () => resolve(), { once: true }),
          )
      }
      if (turn.signal.aborted)
        return yield { type: 'error', message: 'Cancelled', code: 'cancelled' }
      yield { type: 'done', sessionId }
    },
  }
}
