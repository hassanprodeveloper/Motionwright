import { describe, expect, it } from 'vitest'
import { createFakeJobs, createMemoryChat, makeJob } from '../harness/turn/test-fakes'
import { createFakeRunner } from '../harness/turn/test-runner'
import { tmpData } from '../sessions/fakes'
import { createSessionStore } from '../sessions/store'
import { RECOVERY_NOTE, startRecoveryTurns } from './recovery'
import { resetStaleSessions } from './stale'

async function setup(enabled = true) {
  const sessions = createSessionStore(await tmpData())
  const jobs = createFakeJobs()
  const chat = createMemoryChat()
  const fake = createFakeRunner()
  const deps = {
    sessions,
    jobs,
    chat,
    runner: fake.runner,
    settings: { current: () => ({ continueAfterBreak: enabled }) },
  }
  const cutOff = async (state: Record<string, unknown> = {}) => {
    const s = await sessions.create('Long video')
    return sessions.update(s.id, { status: 'working', state: { ...s.state, ...state } })
  }
  return { ...deps, fake, cutOff }
}

describe('AC-15 recovery turn at boot', () => {
  it('starts one labelled <recovery> turn with the plan, the jobs and the last tool results', async () => {
    const t = await setup()
    const s = await t.cutOff({
      plan: [
        { title: 'Voiceover', done: true },
        { title: 'Scene 2', done: false },
      ],
    })
    t.jobs.put(makeJob({ sessionId: s.id, status: 'running', label: 'Rendering scene 2' }))
    await t.chat.add(s.id, {
      type: 'tool-call',
      at: 1,
      id: 'b1',
      toolUseId: 't1',
      name: 'video_render_draft',
      label: 'Rendering',
      state: 'done',
      result: 'queued job',
    })
    const reset = await resetStaleSessions(t.sessions, t.jobs)
    expect(reset).toEqual([s.id])
    const started = await startRecoveryTurns(t, reset)
    expect(started).toEqual([s.id])
    expect(t.fake.resumes).toHaveLength(1)
    const [turn] = t.fake.resumes
    expect(turn?.note).toBe(RECOVERY_NOTE)
    expect(turn?.prompt).toContain('<recovery>')
    expect(turn?.prompt).toContain('- [x] Voiceover')
    expect(turn?.prompt).toContain('first unchecked step: "Scene 2"')
    expect(turn?.prompt).toContain('Rendering scene 2')
    expect(turn?.prompt).toContain('video_render_draft (done): queued job')
  })

  it('does not start a second one for a session listed twice (once per boot)', async () => {
    const t = await setup()
    const s = await t.cutOff()
    await resetStaleSessions(t.sessions, t.jobs)
    await startRecoveryTurns(t, [s.id, s.id])
    expect(t.fake.resumes).toHaveLength(1)
  })

  it('AC-17 does nothing when continueAfterBreak is off', async () => {
    const t = await setup(false)
    const s = await t.cutOff()
    const reset = await resetStaleSessions(t.sessions, t.jobs)
    expect(await startRecoveryTurns(t, reset)).toEqual([])
    expect((await t.sessions.get(s.id))?.status).toBe('idle')
  })

  it('AC-25 a paused chat stays paused and gets no recovery turn', async () => {
    const t = await setup()
    const s = await t.cutOff({ paused: true })
    const reset = await resetStaleSessions(t.sessions, t.jobs)
    expect(reset).toEqual([])
    expect((await t.sessions.get(s.id))?.status).toBe('paused')
    expect(await startRecoveryTurns(t, [s.id])).toEqual([])
  })

  it('leaves a chat that waits to retry to auto-retry', async () => {
    const t = await setup()
    const s = await t.cutOff({ resumeAt: { kind: 'offline', attempt: 0 } })
    const reset = await resetStaleSessions(t.sessions, t.jobs)
    expect(await startRecoveryTurns(t, reset)).toEqual([])
    expect(s.id).toBeDefined()
  })

  it('AC-14 keeps a chat whose waited job was queued again running', async () => {
    const t = await setup()
    const job = makeJob({ sessionId: (await t.cutOff()).id, status: 'running' })
    t.jobs.put(job)
    const s = await t.cutOff({ waitingOn: [job.id] })
    expect(await resetStaleSessions(t.sessions, t.jobs)).not.toContain(s.id)
  })
})
