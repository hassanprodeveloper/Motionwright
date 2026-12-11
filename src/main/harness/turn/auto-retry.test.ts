import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import type { EngineFailure } from '@shared/engine'
import { createFakeEngine } from '../../engine/fake'
import type { FakeStep } from '../../engine/fake'
import { fakeClock } from '../../jobs/test-fakes'
import type { SystemPort } from '../system'
import { createAutoRetry } from './auto-retry'
import { createSessionWriter } from './session-writer'
import { until } from './test-fakes'
import { createRunnerRig } from './test-setup'

type Rig = Awaited<ReturnType<typeof setup>>
const MIN = 60_000

/** A runner on a scripted engine with auto-retry on a fake clock and a fake network. */
async function setup(script: (index: number, now: () => number) => FakeStep[], enabled = true) {
  const clock = fakeClock()
  const net = { online: true, wake: [] as (() => void)[] }
  const system: SystemPort = {
    isOnline: () => net.online,
    onWake: (l) => (net.wake.push(l), () => undefined),
  }
  const engine = createFakeEngine((_t, i) => script(i, clock.now))
  const ref: { current?: ReturnType<typeof createAutoRetry> } = {}
  const late = {
    handle: (...a: Parameters<ReturnType<typeof createAutoRetry>['handle']>) =>
      ref.current!.handle(...a),
    has: (id: string) => ref.current?.has(id) ?? false,
    cancel: (id: string) => ref.current!.cancel(id),
    succeeded: (id: string) => ref.current?.succeeded(id),
  }
  const rig = await createRunnerRig(() => engine, { autoRetry: late })
  ref.current = createAutoRetry({
    sessions: rig.sessions,
    writer: createSessionWriter(rig.deps),
    chat: rig.chat,
    settings: { current: () => ({ continueAfterBreak: enabled }) },
    clock,
    system,
    retry: (id) => rig.runner.retry(id),
    newId: rig.deps.newId,
  })
  return { ...rig, engine, clock, net, auto: ref.current }
}

const notices = (rig: Rig, id: string) =>
  rig.chat
    .blocks(id)
    .filter((b): b is Extract<ChatBlock, { type: 'notice' }> => b.type === 'notice')
const errors = (rig: Rig, id: string) => rig.chat.blocks(id).filter((b) => b.type === 'error')
const fail = (failure: EngineFailure): FakeStep => ({ fail: 'boom', failure })
const ok: FakeStep = { stream: 'done' }

async function send(rig: Rig): Promise<string> {
  const s = await rig.newSession()
  await rig.runner.send(s.id, { text: 'make it' }, 'queue')
  await rig.runner.idle(s.id)
  return s.id
}

describe('AC-16 offline', () => {
  it('waits for the internet, polls every 15 s with no retry count, then carries on', async () => {
    const rig = await setup((i) => (i === 0 ? [fail({ kind: 'offline' })] : [ok]))
    rig.net.online = false
    const id = await send(rig)
    expect(notices(rig, id)[0]).toMatchObject({
      topic: 'wait',
      text: expect.stringMatching(/internet/),
    })
    expect(errors(rig, id)).toHaveLength(0)
    expect(await rig.sessions.get(id)).toMatchObject({
      status: 'working',
      state: { resumeAt: { kind: 'offline', attempt: 0 } },
    })
    for (let i = 0; i < 20; i++) rig.clock.advance(15_000) // many polls, still offline
    expect(rig.engine.turns).toHaveLength(1)
    rig.net.online = true
    rig.clock.advance(15_000)
    await until(() => rig.engine.turns.length === 2)
    await rig.runner.idle(id)
    expect(await rig.sessions.get(id)).toMatchObject({ status: 'done' })
    expect((await rig.sessions.get(id))?.state.resumeAt).toBeUndefined()
    expect(rig.engine.turns[1]?.engineSessionId).toBeDefined()
  })

  it('retries once per reconnect even when a wake event and a poll both fire', async () => {
    const rig = await setup((i) => (i === 0 ? [fail({ kind: 'offline' })] : [ok]))
    rig.net.online = false
    const id = await send(rig)
    rig.net.online = true
    for (const w of rig.net.wake) w()
    for (const w of rig.net.wake) w()
    rig.clock.advance(15_000)
    await until(() => rig.engine.turns.length === 2)
    await rig.runner.idle(id)
    expect(rig.engine.turns).toHaveLength(2)
  })

  it('the wake-from-sleep event re-checks waits at once', async () => {
    const rig = await setup((i) => (i === 0 ? [fail({ kind: 'offline' })] : [ok]))
    rig.net.online = false
    const id = await send(rig)
    rig.net.online = true
    for (const l of rig.net.wake) l()
    await until(() => rig.engine.turns.length === 2)
    await rig.runner.idle(id)
    expect(rig.auto.has(id)).toBe(false)
  })
})

describe('AC-16 usage limit', () => {
  it('waits until the reported reset and shows the time; it does not count', async () => {
    const resetIn = (now: number) => new Date(now + 90 * MIN).toISOString()
    const rig = await setup((i, now) =>
      i < 4 ? [fail({ kind: 'usage-limit', resetAt: resetIn(now()) })] : [ok],
    )
    const id = await send(rig)
    expect(notices(rig, id)[0]?.text).toMatch(/usage limit reached\. Will carry on at \d\d:\d\d/)
    rig.clock.advance(89 * MIN)
    expect(rig.engine.turns).toHaveLength(1)
    rig.clock.advance(MIN)
    await until(() => rig.engine.turns.length === 2)
    await rig.runner.idle(id)
    // fails again at the next reset: still waiting, never an error, however many times
    for (let n = 3; n <= 4; n++) {
      rig.clock.advance(90 * MIN)
      await until(() => rig.engine.turns.length === n)
      await rig.runner.idle(id)
    }
    expect(errors(rig, id)).toHaveLength(0)
  })

  it('gives up with a plain error after 24 usage-limit waits for one turn', async () => {
    const rig = await setup(() => [fail({ kind: 'usage-limit' })])
    const id = await send(rig)
    for (let n = 2; n <= 24; n++) {
      rig.clock.advance(60 * MIN)
      await until(() => rig.engine.turns.length === n)
      await rig.runner.idle(id)
    }
    expect(errors(rig, id)).toHaveLength(0)
    expect((await rig.sessions.get(id))?.state.resumeAt).toMatchObject({ limitWaits: 24 })
    rig.clock.advance(60 * MIN)
    await until(() => rig.engine.turns.length === 25)
    await rig.runner.idle(id)
    expect(errors(rig, id)).toHaveLength(1)
    expect(await rig.sessions.get(id)).toMatchObject({ status: 'failed' })
  })

  it('waits an hour when no reset time is given', async () => {
    const rig = await setup((i) => (i === 0 ? [fail({ kind: 'usage-limit' })] : [ok]))
    const id = await send(rig)
    rig.clock.advance(59 * MIN)
    expect(rig.engine.turns).toHaveLength(1)
    rig.clock.advance(MIN)
    await until(() => rig.engine.turns.length === 2)
    await rig.runner.idle(id)
  })
})

describe('AC-16 back-off', () => {
  it('retries after 30 s, 2 min and 10 min, then shows the error', async () => {
    const rig = await setup(() => [fail({ kind: 'transient' })])
    const id = await send(rig)
    for (const [ms, turns] of [
      [30_000, 2],
      [2 * MIN, 3],
      [10 * MIN, 4],
    ] as const) {
      rig.clock.advance(ms - 1)
      expect(rig.engine.turns).toHaveLength(turns - 1)
      rig.clock.advance(1)
      await until(() => rig.engine.turns.length === turns)
      await rig.runner.idle(id)
    }
    expect(errors(rig, id)).toHaveLength(1)
    expect(await rig.sessions.get(id)).toMatchObject({ status: 'failed' })
    expect(rig.engine.turns).toHaveLength(4)
  })

  it('a success resets the count for the next failure', async () => {
    const rig = await setup((i) => (i === 0 || i === 2 ? [fail({ kind: 'transient' })] : [ok]))
    const id = await send(rig)
    rig.clock.advance(30_000)
    await until(() => rig.engine.turns.length === 2)
    await rig.runner.idle(id)
    await rig.runner.send(id, { text: 'again' }, 'queue')
    await rig.runner.idle(id)
    expect(notices(rig, id)[1]?.text).toMatch(/try 1 of 3/)
  })
})

describe('AC-16 not temporary, AC-17 off', () => {
  it('shows the error at once when the failure is not temporary', async () => {
    const rig = await setup(() => [{ fail: 'Not logged in', code: 'not-ready' }])
    const id = await send(rig)
    expect(errors(rig, id)).toHaveLength(1)
    expect(notices(rig, id)).toHaveLength(0)
  })

  it('does nothing when continueAfterBreak is off', async () => {
    const rig = await setup(() => [fail({ kind: 'transient' })], false)
    const id = await send(rig)
    expect(errors(rig, id)).toHaveLength(1)
    expect(await rig.sessions.get(id)).toMatchObject({ status: 'failed' })
  })
})

describe('AC-16b cancelling a wait', () => {
  it('the Cancel token drops the wait and shows the failure', async () => {
    const rig = await setup(() => [fail({ kind: 'transient' })])
    const id = await send(rig)
    const notice = notices(rig, id)[0]
    await rig.auto.cancelByToken(id, 'wrong')
    expect(rig.auto.has(id)).toBe(true)
    await rig.auto.cancelByToken(id, notice?.action?.token ?? '')
    expect(rig.auto.has(id)).toBe(false)
    expect(notices(rig, id)[0]).toMatchObject({ done: true })
    expect(errors(rig, id)).toHaveLength(1)
    expect(await rig.sessions.get(id)).toMatchObject({ status: 'failed' })
    rig.clock.advance(MIN)
    expect(rig.engine.turns).toHaveLength(1)
  })

  it('a new user message cancels the wait', async () => {
    const rig = await setup((i) => (i === 0 ? [fail({ kind: 'transient' })] : [ok]))
    const id = await send(rig)
    await rig.runner.send(id, { text: 'never mind, do this' }, 'queue')
    await rig.runner.idle(id)
    rig.clock.advance(MIN)
    expect(rig.engine.turns).toHaveLength(2)
    expect((await rig.sessions.get(id))?.state.resumeAt).toBeUndefined()
  })

  it('a saved wait is armed again at boot, with its notice', async () => {
    const rig = await setup(() => [fail({ kind: 'transient' })])
    const id = await send(rig)
    const saved = (await rig.sessions.get(id))?.state.resumeAt
    expect(saved).toMatchObject({ kind: 'backoff', attempt: 1 })
    // simulate a restart: a fresh controller on the same data
    rig.auto.stop()
    const second = createAutoRetry({
      sessions: rig.sessions,
      writer: createSessionWriter(rig.deps),
      chat: rig.chat,
      settings: { current: () => ({ continueAfterBreak: true }) },
      clock: rig.clock,
      system: { isOnline: () => true, onWake: () => () => undefined },
      retry: async () => undefined,
      newId: rig.deps.newId,
    })
    await second.rearm()
    expect(second.has(id)).toBe(true)
    expect(notices(rig, id)).toHaveLength(1)
    expect(await rig.sessions.get(id)).toMatchObject({ status: 'working' })
  })
})
