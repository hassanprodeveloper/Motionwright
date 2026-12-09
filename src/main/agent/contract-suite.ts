import { tmpdir } from 'node:os'
import { describe, expect, it } from 'vitest'
import type { Agent, AgentEvent, AgentTurn, ToolHost } from './port'

export type AgentFactories = {
  /** An agent whose turn says hello and finishes. */
  normal: () => Agent
  /** An agent whose turn never finishes until aborted. */
  hanging: () => Agent
}

const host: ToolHost = { call: async () => ({ ok: true, message: 'ok' }) }

export const turn = (signal: AbortSignal = new AbortController().signal): AgentTurn => ({
  prompt: 'hello',
  context: 'Kind: video (locked)',
  workingDir: tmpdir(),
  signal,
  tools: host,
})

export async function collect(agent: Agent, t: AgentTurn): Promise<AgentEvent[]> {
  const events: AgentEvent[] = []
  for await (const e of agent.runTurn(t)) events.push(e)
  return events
}

/** The contract every Agent adapter must pass (ADR 0003: one contract test per capability). */
export function runAgentContract(name: string, make: AgentFactories): void {
  describe(`Agent contract: ${name}`, () => {
    it('ends a normal turn with exactly one terminal event, last', async () => {
      const events = await collect(make.normal(), turn())
      const terminal = events.filter((e) => e.type === 'done' || e.type === 'error')
      expect(terminal).toHaveLength(1)
      expect(events.at(-1)).toBe(terminal[0])
    })

    it('stops promptly and reports cancelled when aborted', async () => {
      const ctrl = new AbortController()
      const pending = collect(make.hanging(), turn(ctrl.signal))
      setTimeout(() => ctrl.abort(), 20)
      const events = await pending
      expect(events.at(-1)).toMatchObject({ type: 'error', code: 'cancelled' })
    })

    it('never throws when the signal is already aborted', async () => {
      const ctrl = new AbortController()
      ctrl.abort()
      const events = await collect(make.normal(), turn(ctrl.signal))
      expect(events.at(-1)?.type).toBe('error')
    })
  })
}
