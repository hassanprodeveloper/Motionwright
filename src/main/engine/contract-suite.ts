import { tmpdir } from 'node:os'
import { describe, expect, it } from 'vitest'
import { EngineEvent } from '@shared/engine'
import type { Engine, EngineTurnInput } from './port'

/** Factories for the engine contract (ADR 0003, 0020): the gate for every engine adapter. */
export type EngineFactories = {
  /** A turn that streams some text and finishes. */
  normal: () => Engine
  /** A turn that never finishes until aborted. */
  hanging: () => Engine
}

export const engineTurn = (overrides: Partial<EngineTurnInput> = {}): EngineTurnInput => ({
  prompt: 'hello',
  systemPrompt: 'You are a test agent.',
  bearings: 'Brief: (none)',
  workingDir: tmpdir(),
  mcp: {
    serverName: 'motionwright',
    url: 'http://127.0.0.1:1/mcp',
    token: 't',
    allowedTools: ['studio_ask'],
  },
  signal: new AbortController().signal,
  ...overrides,
})

export async function collectEvents(engine: Engine, turn: EngineTurnInput): Promise<EngineEvent[]> {
  const events: EngineEvent[] = []
  for await (const e of engine.runTurn(turn)) events.push(e)
  return events
}

const terminal = (e: EngineEvent): boolean => e.type === 'done' || e.type === 'error'

/** Spec 047 AC-10: the contract every Engine adapter passes. */
export function runEngineContract(name: string, make: EngineFactories): void {
  describe(`Engine contract: ${name}`, () => {
    it('AC-10 ends a normal turn with exactly one terminal event, last', async () => {
      const events = await collectEvents(make.normal(), engineTurn())
      expect(events.filter(terminal)).toHaveLength(1)
      expect(events.at(-1)).toMatchObject({ type: 'done' })
    })

    it('AC-10 emits only schema-valid events', async () => {
      for (const e of await collectEvents(make.normal(), engineTurn()))
        expect(EngineEvent.safeParse(e).success).toBe(true)
    })

    it('AC-10 closes every streamed block after its deltas', async () => {
      const events = await collectEvents(make.normal(), engineTurn())
      const keys = new Set(events.flatMap((e) => (e.type === 'delta' ? [e.key] : [])))
      for (const key of keys) {
        const lastDelta = events.findLastIndex((e) => e.type === 'delta' && e.key === key)
        const end = events.findIndex((e) => e.type === 'block-end' && e.key === key)
        expect(end).toBeGreaterThan(lastDelta)
      }
    })

    it('AC-10 reports an engine session id on done when it can resume', async () => {
      const engine = make.normal()
      const done = (await collectEvents(engine, engineTurn())).at(-1)
      if (engine.capabilities.resume)
        expect(done).toMatchObject({ type: 'done', engineSessionId: expect.any(String) })
    })

    it('AC-10 stops promptly and reports cancelled when aborted', async () => {
      const ctrl = new AbortController()
      const started = Date.now()
      const pending = collectEvents(make.hanging(), engineTurn({ signal: ctrl.signal }))
      setTimeout(() => ctrl.abort(), 30)
      const events = await pending
      expect(events.at(-1)).toMatchObject({ type: 'error', code: 'cancelled' })
      expect(Date.now() - started).toBeLessThan(5_000)
    })

    it('AC-10 never throws when the signal is already aborted', async () => {
      const ctrl = new AbortController()
      ctrl.abort()
      const events = await collectEvents(make.normal(), engineTurn({ signal: ctrl.signal }))
      expect(events.filter(terminal)).toHaveLength(1)
      expect(events.at(-1)).toMatchObject({ type: 'error', code: 'cancelled' })
    })
  })
}
