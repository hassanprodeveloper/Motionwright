import { describe, expect, it } from 'vitest'
import { collectEvents, engineTurn, runEngineContract } from './contract-suite'
import { createFakeEngine } from './fake'

describe('fake engine', () => {
  it('AC-11 streams text and thinking as deltas with one key per block, then done', async () => {
    const engine = createFakeEngine(
      [{ stream: 'Let me think', channel: 'thinking' }, { stream: 'Hello there friend' }],
      { engineSessionId: 'e1' },
    )
    const events = await collectEvents(engine, engineTurn())
    const text = events.flatMap((e) => (e.type === 'delta' && e.channel === 'text' ? [e] : []))
    expect(text.map((d) => d.text).join('')).toBe('Hello there friend')
    expect(new Set(text.map((d) => d.key)).size).toBe(1)
    expect(events.some((e) => e.type === 'delta' && e.channel === 'thinking')).toBe(true)
    expect(events.filter((e) => e.type === 'block-end')).toHaveLength(2)
    expect(events.at(-1)).toMatchObject({ type: 'done', engineSessionId: 'e1' })
  })

  it('AC-11 calls an allowed tool with start, input and result events', async () => {
    const calls: string[] = []
    const engine = createFakeEngine([{ tool: 'studio_ask', input: { q: 1 } }], {
      callTool: async (_mcp, tool) => (calls.push(tool), { ok: true, text: 'asked' }),
    })
    const events = await collectEvents(engine, engineTurn())
    expect(calls).toEqual(['studio_ask'])
    expect(events.slice(0, 3)).toEqual([
      { type: 'tool-start', id: expect.any(String), name: 'mcp__motionwright__studio_ask' },
      { type: 'tool-input', id: expect.any(String), input: { q: 1 } },
      { type: 'tool-result', id: expect.any(String), ok: true, text: 'asked' },
    ])
  })

  it('AC-11 refuses a tool that is not allowed this turn', async () => {
    const engine = createFakeEngine([{ tool: 'video_render', input: {} }])
    const result = (await collectEvents(engine, engineTurn())).find((e) => e.type === 'tool-result')
    expect(result).toMatchObject({ ok: false, text: expect.stringMatching(/not allowed/i) })
  })

  it('AC-11 fails with the scripted code and reports retries', async () => {
    const engine = createFakeEngine([
      { retry: { attempt: 1, max: 3 } },
      { fail: 'gone', code: 'session-lost' },
    ])
    const events = await collectEvents(engine, engineTurn())
    expect(events).toEqual([
      { type: 'retry', attempt: 1, max: 3 },
      { type: 'error', message: 'gone', code: 'session-lost' },
    ])
  })

  it('AC-11 records every turn and can script per turn', async () => {
    const engine = createFakeEngine((turn, i) =>
      i === 0 && turn.engineSessionId
        ? [{ fail: 'lost', code: 'session-lost' }]
        : [{ stream: 'ok' }],
    )
    await collectEvents(engine, engineTurn({ engineSessionId: 'old' }))
    await collectEvents(engine, engineTurn({ prompt: 'second' }))
    expect(engine.turns.map((t) => t.prompt)).toEqual(['hello', 'second'])
    expect(engine.capabilities.id).toBe('fake')
  })
})

describe('fake engine session ids', () => {
  it('AC-11 reports the id it was given, like the CLI', async () => {
    const engine = createFakeEngine([{ stream: 'ok' }])
    const given = await collectEvents(engine, engineTurn({ newEngineSessionId: 'n1' }))
    expect(given.at(-1)).toMatchObject({ type: 'done', engineSessionId: 'n1' })
    const resumed = await collectEvents(engine, engineTurn({ engineSessionId: 'r1' }))
    expect(resumed.at(-1)).toMatchObject({ type: 'done', engineSessionId: 'r1' })
  })

  it('AC-11 with resume false reports no id and says it cannot resume', async () => {
    const engine = createFakeEngine([{ stream: 'ok' }], { resume: false })
    expect(engine.capabilities.resume).toBe(false)
    const done = (await collectEvents(engine, engineTurn())).at(-1)
    expect(done).toEqual({ type: 'done' })
  })
})

runEngineContract('fake', {
  normal: () => createFakeEngine([{ stream: 'Hello world' }]),
  hanging: () => createFakeEngine([{ hang: true }]),
})
