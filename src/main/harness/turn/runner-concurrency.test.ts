import { describe, expect, it } from 'vitest'
import { tick, until } from './test-fakes'
import type { RecordingBus } from './test-fakes'

/** True once the session pushed a status event (its turn reached the slot queue). */
const hasStatus = (bus: RecordingBus, id: string): boolean =>
  bus.events.some((e) => e.sessionId === id && e.type === 'status')
import { createGatedEngine } from './test-engines'
import { createRunnerRig } from './test-setup'

describe('turn concurrency', () => {
  it('AC-24 runs at most maxConcurrentTurns and starts waiting sessions in FIFO order', async () => {
    const gated = createGatedEngine()
    const rig = await createRunnerRig(() => gated.engine, {
      settings: { current: () => ({ maxConcurrentTurns: 1 }) },
    })
    const [a, b, c] = [await rig.newSession(), await rig.newSession(), await rig.newSession()]
    if (!a || !b || !c) throw new Error('sessions')
    await rig.runner.send(a.id, { text: 'a' }, 'queue')
    await until(() => rig.runner.isRunning(a.id))
    await rig.runner.send(b.id, { text: 'b' }, 'queue')
    await rig.runner.send(c.id, { text: 'c' }, 'queue')
    await until(() => hasStatus(rig.bus, b.id) && hasStatus(rig.bus, c.id))
    expect(gated.turns).toHaveLength(1)
    expect(rig.runner.isRunning(b.id)).toBe(false)
    const waiting = rig.bus.events.find((e) => e.sessionId === b.id && e.type === 'status')
    expect(waiting).toMatchObject({
      status: 'working',
      activity: { label: expect.stringMatching(/wait/i) },
    })
    gated.finish()
    await until(() => gated.turns.length === 2)
    expect(gated.turns[1]?.workingDir).toBe(rig.deps.sessionDir(b.id))
    gated.finish()
    await until(() => gated.turns.length === 3)
    expect(gated.turns[2]?.workingDir).toBe(rig.deps.sessionDir(c.id))
    gated.finish()
    await rig.runner.idle(c.id)
  })

  it('AC-25 cancelling a session that waits for a slot removes it without running', async () => {
    const gated = createGatedEngine()
    const rig = await createRunnerRig(() => gated.engine, {
      settings: { current: () => ({ maxConcurrentTurns: 1 }) },
    })
    const a = await rig.newSession()
    const b = await rig.newSession()
    await rig.runner.send(a.id, { text: 'a' }, 'queue')
    await until(() => rig.runner.isRunning(a.id))
    await rig.runner.send(b.id, { text: 'b' }, 'queue')
    await rig.runner.cancel(b.id)
    await rig.runner.idle(b.id)
    gated.finish()
    await rig.runner.idle(a.id)
    expect(gated.turns).toHaveLength(1)
    expect(await rig.sessions.get(b.id)).toMatchObject({ status: 'idle' })
  })

  it('AC-24 keeps send order for slots even when an earlier session is slower before it waits', async () => {
    const gated = createGatedEngine()
    const slow = new Set<string>()
    const rig = await createRunnerRig(() => gated.engine, {
      settings: { current: () => ({ maxConcurrentTurns: 1 }) },
      // b's steps before the slot (verify reset, user block) take far longer than c's.
      resetVerifyBudgets: async (dir) => {
        if (slow.has(dir)) await tick(80)
      },
    })
    const [a, b, c] = [await rig.newSession(), await rig.newSession(), await rig.newSession()]
    slow.add(rig.deps.sessionDir(b.id))
    await rig.runner.send(a.id, { text: 'a' }, 'queue')
    await until(() => rig.runner.isRunning(a.id))
    await rig.runner.send(b.id, { text: 'b' }, 'queue')
    await rig.runner.send(c.id, { text: 'c' }, 'queue')
    await until(() => hasStatus(rig.bus, c.id)) // c is past its quick steps while b is still slow
    gated.finish()
    await until(() => gated.turns.length === 2)
    expect(gated.turns[1]?.workingDir).toBe(rig.deps.sessionDir(b.id))
    gated.finish()
    await until(() => gated.turns.length === 3)
    expect(gated.turns[2]?.workingDir).toBe(rig.deps.sessionDir(c.id))
    gated.finish()
    await rig.runner.idle(c.id)
  })
})
