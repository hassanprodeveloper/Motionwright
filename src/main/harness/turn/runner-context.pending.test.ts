import { describe, expect, it } from 'vitest'
import { createFakeEngine } from '../../engine/fake'
import { until } from './test-fakes'
import { createGatedEngine } from './test-engines'
import { createRunnerRig } from './test-setup'

describe('chat context across turns', () => {
  it('AC-38 saves the new engine session id before the first turn runs', async () => {
    const gated = createGatedEngine()
    const rig = await createRunnerRig(() => gated.engine)
    const s = await rig.newSession()
    await rig.runner.send(s.id, { text: 'first' }, 'queue')
    await until(() => gated.turns.length === 1)
    const chosen = gated.turns[0]?.newEngineSessionId
    expect(chosen).toEqual(expect.any(String))
    expect(gated.turns[0]?.engineSessionId).toBeUndefined()
    expect((await rig.sessions.get(s.id))?.engineSessionId).toBe(chosen)
    await rig.runner.cancel(s.id)
    await rig.runner.idle(s.id)
    await rig.runner.send(s.id, { text: 'second' }, 'queue')
    await until(() => gated.turns.length === 2)
    expect(gated.turns[1]?.engineSessionId).toBe(chosen)
    expect(gated.turns[1]?.newEngineSessionId).toBeUndefined()
    gated.finish()
    await rig.runner.idle(s.id)
  })

  it('AC-38 a failed first turn still leaves the session to continue', async () => {
    const engine = createFakeEngine((_t, i) => (i === 0 ? [{ fail: 'crash' }] : [{ stream: 'ok' }]))
    const rig = await createRunnerRig(() => engine)
    const s = await rig.newSession()
    await rig.runner.send(s.id, { text: 'first' }, 'queue')
    await rig.runner.idle(s.id)
    await rig.runner.send(s.id, { text: 'second' }, 'queue')
    await rig.runner.idle(s.id)
    expect(engine.turns[1]?.engineSessionId).toBe(engine.turns[0]?.newEngineSessionId)
    expect(engine.turns[1]?.transcript).toBeUndefined()
  })

  it('AC-22 rebuilds a lost engine session once, under a new saved id, with the transcript', async () => {
    const engine = createFakeEngine((turn) =>
      turn.engineSessionId ? [{ fail: 'lost', code: 'session-lost' }] : [{ stream: 'back' }],
    )
    const rig = await createRunnerRig(() => engine)
    const s = await rig.newSession({ engineSessionId: 'old' })
    await rig.chat.add(s.id, { type: 'text', id: 'e1', role: 'user', text: 'earlier idea' })
    await rig.runner.send(s.id, { text: 'continue' }, 'queue')
    await rig.runner.idle(s.id)
    expect(engine.turns).toHaveLength(2)
    const rebuilt = engine.turns[1]
    expect(rebuilt?.engineSessionId).toBeUndefined()
    expect(rebuilt?.newEngineSessionId).toEqual(expect.any(String))
    expect(rebuilt?.newEngineSessionId).not.toBe('old')
    expect(rebuilt?.transcript).toContain('User: earlier idea')
    expect(rebuilt?.transcript).not.toContain('continue')
    expect(rebuilt?.prompt).toContain('continue')
    expect(rebuilt?.systemPrompt).toBe(engine.turns[0]?.systemPrompt)
    const users = rig.chat.blocks(s.id).filter((b) => b.type === 'text' && b.role === 'user')
    expect(users).toHaveLength(2)
    expect(await rig.sessions.get(s.id)).toMatchObject({
      engineSessionId: rebuilt?.newEngineSessionId,
      status: 'done',
    })
  })

  it('AC-22 fails when the rebuilt session is lost again', async () => {
    const engine = createFakeEngine([{ fail: 'lost', code: 'session-lost' }])
    const rig = await createRunnerRig(() => engine)
    const s = await rig.newSession({ engineSessionId: 'old' })
    await rig.runner.send(s.id, { text: 'continue' }, 'queue')
    await rig.runner.idle(s.id)
    expect(engine.turns).toHaveLength(2)
    expect(await rig.sessions.get(s.id)).toMatchObject({ status: 'failed' })
  })

  it('AC-40 an engine that cannot resume gets no ids and the transcript every turn', async () => {
    const engine = createFakeEngine([{ stream: 'ok' }], { resume: false })
    const rig = await createRunnerRig(() => engine)
    const s = await rig.newSession()
    await rig.runner.send(s.id, { text: 'one' }, 'queue')
    await rig.runner.idle(s.id)
    await rig.runner.send(s.id, { text: 'two' }, 'queue')
    await rig.runner.idle(s.id)
    for (const t of engine.turns) {
      expect(t.engineSessionId).toBeUndefined()
      expect(t.newEngineSessionId).toBeUndefined()
    }
    expect(engine.turns[1]?.transcript).toContain('User: one')
    expect(engine.turns[1]?.transcript).toContain('Agent: ok')
    expect(engine.turns[1]?.transcript).not.toContain('two')
    expect((await rig.sessions.get(s.id))?.engineSessionId).toBeUndefined()
  })

  it('AC-41 two tabs sending to one session never run two turns or fork the engine session', async () => {
    const gated = createGatedEngine()
    const rig = await createRunnerRig(() => gated.engine)
    const s = await rig.newSession()
    await Promise.all([
      rig.runner.send(s.id, { text: 'from tab A' }, 'queue'),
      rig.runner.send(s.id, { text: 'from tab B' }, 'queue'),
    ])
    await until(() => gated.turns.length >= 1)
    expect(gated.turns).toHaveLength(1)
    gated.finish()
    await until(() => gated.turns.length === 2)
    expect(gated.turns[1]?.engineSessionId).toBe(gated.turns[0]?.newEngineSessionId)
    expect(gated.turns.map((t) => t.prompt).join(' ')).toContain('from tab B')
    gated.finish()
    await rig.runner.idle(s.id)
  })
})
