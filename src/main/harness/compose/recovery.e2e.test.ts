import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { FakeStep } from '../../engine/fake'
import { buildKit, until } from './e2e-kit'
import { fakeNet, kitClock, partsPack, partsState, settingsWith } from './recovery-kit'

type Kit = Awaited<ReturnType<typeof buildKit>>
const ok: FakeStep[] = [{ stream: 'Ok.' }]
const JOB = {
  lane: 'audio',
  kind: 'test.parts',
  payload: { parts: 3 },
  label: 'Voiceover',
} as const

/** Starts the same app folder again, like a restart. */
const restart = (kit: Kit, script: Parameters<typeof buildKit>[0], extra = {}) =>
  buildKit(script, { root: kit.root, dataDir: join(kit.root, 'data'), ...extra })

/** A session with a waited test job in the queue. */
async function withJob(kit: Kit) {
  const id = await kit.create('Make a long voiceover')
  await kit.harness.runner.idle(id)
  const { job } = await kit.harness.queue.enqueue({ ...JOB, sessionId: id, waitedOn: true })
  await kit.harness.tools.trackJob(id, {
    id: job.id,
    lane: JOB.lane,
    label: JOB.label,
    waitedOn: true,
  })
  await kit.harness.store.update(id, { status: 'working' })
  return { id, job }
}

describe('AC-13, AC-14 a resumable job survives a restart', () => {
  it('is queued again, skips finished parts and wakes the chat once', async () => {
    const state = partsState()
    const a = await buildKit(ok, { extraPacks: [partsPack(state)] })
    const { id, job } = await withJob(a)
    await until(async () => state.gates.has(1))
    state.release(1)
    await until(async () => state.gates.has(2))
    await a.harness.stop() // the app closes while part 2 is being made
    expect((await a.harness.queue.get(job.id))?.status).toBe('interrupted')

    const again = partsState(true)
    again.done = state.done
    const b = await restart(a, ok, { extraPacks: [partsPack(again)] })
    await until(async () => (await b.blocks(id)).some((x) => x.type === 'note'))
    await until(async () => b.fake.turns.length > 0) // the resumed turn starts after the note
    await b.harness.settled()
    const jobs = await b.harness.queue.list({ sessionId: id })
    const retry = jobs.find((j) => j.retryOf === job.id)
    expect(retry).toMatchObject({ status: 'done', attempt: 1, waitedOn: true })
    expect(again.ran).toEqual([2, 3]) // part 1 was not made again
    expect(again.roots).toEqual([job.id])
    expect(b.fake.turns).toHaveLength(1)
    expect(b.fake.turns[0]?.prompt).toContain('<background-result>')
    expect(b.fake.turns[0]?.prompt).not.toContain('<recovery>')
    expect((await b.harness.store.get(id))?.state.waitingOn).toEqual([])
  })
})

describe('AC-15, AC-17, AC-18 recovery turn after a cut-off', () => {
  it('starts one labelled <recovery> turn per boot, and none the next time', async () => {
    const a = await buildKit([{ hang: true }])
    const id = await a.create('Make a poster')
    await until(async () => (await a.harness.store.get(id))?.status === 'working')
    await a.harness.store.update(id, {
      state: {
        ...(await a.harness.store.get(id))!.state,
        plan: [
          { title: 'Draft', done: true },
          { title: 'Export', done: false },
        ],
      },
    })
    await a.harness.stop()

    const b = await restart(a, [{ stream: 'Back on it.' }])
    await until(async () => b.fake.turns.length === 1)
    await b.harness.runner.idle(id)
    expect(b.fake.turns[0]?.prompt).toContain('<recovery>')
    expect(b.fake.turns[0]?.prompt).toContain('first unchecked step: "Export"')
    const note = (await b.blocks(id)).find((x) => x.type === 'note')
    expect(note).toMatchObject({ text: 'Carrying on after the app closed' })

    await b.harness.settled()
    await b.harness.stop() // a real restart: the previous run is gone before the next one starts
    const c = await restart(a, ok)
    await c.harness.settled()
    expect(c.fake.turns).toHaveLength(0)
    expect((await c.harness.store.get(id))?.status).toBe('done')
  })

  it('AC-17 does nothing when continueAfterBreak is off', async () => {
    const a = await buildKit([{ hang: true }])
    const id = await a.create('Make a poster')
    await until(async () => (await a.harness.store.get(id))?.status === 'working')
    await a.harness.stop()
    const b = await restart(a, ok, { settings: await settingsWith(false) })
    await b.harness.settled()
    // Both harnesses share one store in this test, so the old one's cut-off turn may settle late.
    await until(async () => (await b.harness.store.get(id))?.status === 'idle')
    expect(b.fake.turns).toHaveLength(0)
  })
})

describe('AC-16, AC-16b waiting for the internet', () => {
  const offline: FakeStep[] = [
    { fail: 'Unable to connect (ENOTFOUND)', failure: { kind: 'offline' } },
  ]

  it('waits, shows a notice, and carries on in the same engine session when the network is back', async () => {
    const clock = kitClock()
    const { net, system } = fakeNet()
    net.online = false
    const kit = await buildKit((_t, i) => (i === 0 ? offline : ok), { clock, system })
    const id = await kit.create('Make a poster')
    await kit.harness.runner.idle(id)
    const notice = (await kit.blocks(id)).find((b) => b.type === 'notice')
    expect(notice).toMatchObject({ topic: 'wait', text: expect.stringContaining('internet') })
    expect((await kit.harness.store.get(id))?.state.resumeAt).toMatchObject({ kind: 'offline' })
    net.online = true
    clock.advance(15_000)
    await until(async () => kit.fake.turns.length === 2)
    await kit.harness.runner.idle(id)
    expect(kit.fake.turns[1]?.engineSessionId).toBe(kit.fake.turns[0]?.newEngineSessionId)
    expect((await kit.harness.store.get(id))?.state.resumeAt).toBeUndefined()
  })

  it('Cancel on the notice stops the wait and shows the failure', async () => {
    const { net, system } = fakeNet()
    net.online = false
    const kit = await buildKit(offline, { clock: kitClock(), system })
    const id = await kit.create('Make a poster')
    await kit.harness.runner.idle(id)
    const notice = (await kit.blocks(id)).find((b) => b.type === 'notice')
    const token = notice?.type === 'notice' ? (notice.action?.token ?? '') : ''
    await kit.h['chat:cancelWait']({ id, token })
    expect((await kit.blocks(id)).some((b) => b.type === 'error')).toBe(true)
    expect(await kit.harness.store.get(id)).toMatchObject({ status: 'failed' })
    expect((await kit.harness.store.get(id))?.state.resumeAt).toBeUndefined()
  })

  it('a saved wait is picked up after a restart', async () => {
    const off = fakeNet()
    off.net.online = false
    const a = await buildKit(offline, { clock: kitClock(), system: off.system })
    const id = await a.create('Make a poster')
    await a.harness.runner.idle(id)
    await a.harness.stop()
    const b = await restart(a, ok, { clock: kitClock(), system: fakeNet().system })
    await until(async () => b.fake.turns.length === 1)
    await b.harness.runner.idle(id)
    expect((await b.harness.store.get(id))?.status).toBe('done')
  })
})

describe('AC-21 to AC-26 pause, continue and pause all', () => {
  it('pause holds a long job at a part, survives a restart, and continue finishes it', async () => {
    const state = partsState()
    const a = await buildKit(ok, { extraPacks: [partsPack(state)] })
    const { id, job } = await withJob(a)
    await until(async () => state.gates.has(1))
    await a.h['jobs:pause']({ sessionId: id })
    expect(await a.harness.store.get(id)).toMatchObject({
      status: 'paused',
      state: { paused: true },
    })
    state.release(1) // part 1 finishes; the runner stops before part 2
    await until(async () => (await a.harness.queue.get(job.id))?.status === 'paused')
    expect(state.ran).toEqual([1])
    await a.harness.stop()

    const again = partsState(true)
    again.done = state.done
    const b = await restart(a, ok, { extraPacks: [partsPack(again)] })
    await b.harness.settled()
    expect(b.fake.turns).toHaveLength(0) // AC-25: no recovery turn while paused
    expect((await b.harness.store.get(id))?.status).toBe('paused')
    expect((await b.harness.queue.get(job.id))?.status).toBe('paused')

    await b.h['jobs:continue']({ sessionId: id })
    await until(async () => (await b.harness.queue.get(job.id))?.status === 'done')
    await until(async () => b.fake.turns.length === 2)
    await b.harness.settled()
    expect(again.ran).toEqual([2, 3])
    expect(b.fake.turns[0]?.prompt).toContain('<resumed>')
    expect(b.fake.turns[1]?.prompt).toContain('<background-result>')
    expect((await b.harness.store.get(id))?.state.paused).toBeUndefined()
  })

  it('pause all holds every queued job and resume all releases them', async () => {
    const state = partsState(true)
    const kit = await buildKit(ok, { extraPacks: [partsPack(state)] })
    await kit.h['jobs:pauseAll']()
    expect(await kit.h['jobs:queueState']()).toEqual({ pausedAll: true })
    const { job } = await withJob(kit)
    await kit.harness.queue.idle()
    expect((await kit.harness.queue.get(job.id))?.status).toBe('queued')
    await kit.h['jobs:resumeAll']()
    await until(async () => (await kit.harness.queue.get(job.id))?.status === 'done')
    await kit.harness.settled()
  })
})
