import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import type { Job } from '@shared/jobs'
import { createFakeEngine } from '../../engine/fake'
import { createAutoRetry } from './auto-retry'
import { createPauser, PAUSED_NOTE } from './pauser'
import { createSessionWriter } from './session-writer'
import { createGatedEngine } from './test-engines'
import { createFakeJobs, makeJob, statuses, until } from './test-fakes'
import { createRunnerRig } from './test-setup'

/** A pauser on a runner rig; the queue is a recording fake over fake jobs. */
async function setup(engine = createFakeEngine([{ stream: 'ok' }])) {
  const rig = await createRunnerRig(() => engine)
  const jobs = createFakeJobs()
  const calls: string[] = []
  const queue = {
    ...jobs,
    cancel: async (id: string): Promise<Job> => {
      calls.push(`cancel ${id}`)
      const job = (await jobs.get(id)) as Job
      const next: Job = { ...job, status: 'cancelled' }
      jobs.put(next)
      return next
    },
    pauseSession: async (id: string) => {
      calls.push(`pause ${id}`)
      for (const j of await jobs.list({ sessionId: id }))
        if (j.status === 'queued') jobs.put({ ...j, status: 'paused' })
    },
    resumeSession: async (id: string) => {
      calls.push(`resume ${id}`)
      for (const j of await jobs.list({ sessionId: id }))
        if (j.status === 'paused') jobs.put({ ...j, status: 'queued' })
    },
  }
  const writer = createSessionWriter(rig.deps)
  const autoRetry = createAutoRetry({
    sessions: rig.sessions,
    writer,
    chat: rig.chat,
    settings: { current: () => ({ continueAfterBreak: true }) },
    clock: { now: () => Date.now(), setTimer: () => () => undefined },
    system: { isOnline: () => true, onWake: () => () => undefined },
    retry: (id) => rig.runner.retry(id),
    newId: randomUUID,
  })
  const pauser = createPauser({
    sessions: rig.sessions,
    writer,
    chat: rig.chat,
    queue,
    runner: rig.runner,
    autoRetry,
    now: Date.now,
    newId: randomUUID,
  })
  return { ...rig, engine, jobs, queue, calls, pauser }
}

describe('AC-21 pause', () => {
  it('saves paused, holds the jobs and sets the status', async () => {
    const rig = await setup()
    const s = await rig.newSession()
    const queued = makeJob({ sessionId: s.id, status: 'queued' })
    rig.jobs.put(queued)
    await rig.pauser.pause(s.id)
    expect(await rig.sessions.get(s.id)).toMatchObject({
      status: 'paused',
      state: { paused: true },
    })
    expect((await rig.jobs.get(queued.id))?.status).toBe('paused')
    expect(rig.chat.blocks(s.id).some((b) => b.type === 'notice' && b.text === PAUSED_NOTE)).toBe(
      true,
    )
    expect(statuses(rig.bus, s.id).at(-1)).toBe('paused')
  })

  it('ends a running turn and keeps the status paused', async () => {
    const gated = createGatedEngine()
    const rig = await createRunnerRig(() => gated.engine)
    const s = await rig.newSession()
    const writer = createSessionWriter(rig.deps)
    const noop = async () => undefined
    const pauser = createPauser({
      sessions: rig.sessions,
      writer,
      chat: rig.chat,
      queue: {
        list: async () => [],
        cancel: noop as never,
        pauseSession: noop,
        resumeSession: noop,
      },
      runner: rig.runner,
      autoRetry: { cancel: noop },
      now: Date.now,
      newId: randomUUID,
    })
    await rig.runner.send(s.id, { text: 'make it' }, 'queue')
    await until(() => rig.runner.isRunning(s.id))
    await pauser.pause(s.id)
    await rig.runner.idle(s.id)
    expect(await rig.sessions.get(s.id)).toMatchObject({ status: 'paused' })
  })

  it('does not wake on a finished job while paused', async () => {
    const rig = await setup()
    const s = await rig.newSession()
    await rig.pauser.pause(s.id)
    expect(rig.engine.turns).toHaveLength(0)
  })
})

describe('AC-22 continue', () => {
  it('releases held jobs and starts one <resumed> turn with the plan and the held jobs', async () => {
    const rig = await setup()
    const s = await rig.newSession()
    await rig.sessions.update(s.id, {
      state: {
        ...s.state,
        plan: [
          { title: 'Voiceover', done: true },
          { title: 'Scene 1', done: false },
        ],
      },
    })
    const held = makeJob({ sessionId: s.id, status: 'queued', label: 'Rendering scene 1' })
    rig.jobs.put(held)
    await rig.pauser.pause(s.id)
    await rig.pauser.continue(s.id)
    await rig.runner.idle(s.id)
    expect((await rig.jobs.get(held.id))?.status).toBe('queued')
    expect(rig.engine.turns).toHaveLength(1)
    const prompt = rig.engine.turns[0]?.prompt ?? ''
    expect(prompt).toContain('<resumed>')
    expect(prompt).toContain('- [x] Voiceover')
    expect(prompt).toContain('first unchecked step: "Scene 1"')
    expect(prompt).toContain('Rendering scene 1')
    const after = await rig.sessions.get(s.id)
    expect(after?.state.paused).toBeUndefined()
    expect(after?.status).not.toBe('paused')
    expect(
      rig.chat
        .blocks(s.id)
        .some((b) => b.type === 'note' && /Continuing after a pause/.test(b.text)),
    ).toBe(true)
  })

  it('does nothing for a chat that is not paused', async () => {
    const rig = await setup()
    const s = await rig.newSession()
    await rig.pauser.continue(s.id)
    expect(rig.engine.turns).toHaveLength(0)
  })
})

describe('AC-24 stop', () => {
  it('cancels the chat jobs, clears waits and leaves the chat idle and not paused', async () => {
    const rig = await setup()
    const s = await rig.newSession()
    const running = makeJob({ sessionId: s.id, status: 'running' })
    const queued = makeJob({ sessionId: s.id, status: 'queued' })
    const done = makeJob({ sessionId: s.id, status: 'done' })
    for (const j of [running, queued, done]) rig.jobs.put(j)
    await rig.sessions.update(s.id, {
      state: { ...s.state, waitingOn: [running.id], paused: true },
    })
    await rig.pauser.stop(s.id)
    expect(rig.calls).toEqual([`cancel ${running.id}`, `cancel ${queued.id}`])
    const after = await rig.sessions.get(s.id)
    expect(after).toMatchObject({ status: 'idle', state: { waitingOn: [] } })
    expect(after?.state.paused).toBeUndefined()
  })
})
