import type { Agent, AgentEvent, AgentTurn } from './port'

export type FakeStep =
  | { say: string }
  | { tool: string; input: unknown }
  | { fail: string; code?: Extract<AgentEvent, { type: 'error' }>['code'] }
  | { hang: true }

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
        else if ('tool' in step) await turn.tools.call(step.tool, step.input)
        else if ('fail' in step)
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
