import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Job } from '@shared/jobs'
import { createSessionStore } from '../../sessions/store'
import { isTerminal, startAutoResume } from './auto-resume'
import { createFakeJobs, createRecordingBus, makeJob, statuses, tick } from './test-fakes'
import type { TurnRunnerService } from './types'

function fakeRunner() {
  const running = new Set<string>()
  const resumes: { sessionId: string; prompt: string; note: string }[] = []
  const listeners = new Set<(id: string) => void>()
  const runner: Pick<TurnRunnerService, 'isRunning' | 'resume' | 'onTurnEnd'> = {
    isRunning: (id) => running.has(id),
    resume: async (sessionId, prompt, note) => void resumes.push({ sessionId, prompt, note }),
    onTurnEnd: (l) => (listeners.add(l), () => void listeners.delete(l)),
  }
  const endTurn = (id: string): void => {
    running.delete(id)
    for (const l of listeners) l(id)
  }
  return { runner, running, resumes, endTurn }
}

async function rig() {
  const sessions = createSessionStore(await mkdtemp(join(tmpdir(), 'mw-resume-')))
  const jobs = createFakeJobs()
  const bus = createRecordingBus()
  const r = fakeRunner()
  startAutoResume({ jobs, sessions, runner: r.runner, bus, now: () => 1, newId: () => 'id' })
  const session = await sessions.create('Chat')
  const waitFor = async (...ids: string[]) => sessions.update(session.id, { state: { ...session.state, waitingOn: ids } })
  const finish = async (job: Job, status: Job['status'] = 'done'): Promise<void> => {
    jobs.emit({ ...job, status, result: { summary: `${job.label} ok`, handles: [] } })
    await tick(10)
  }
  return { sessions, jobs, bus, ...r, session, waitFor, finish }
}

describe('auto-resume', () => {
  it('AC-29 a waited job ending resumes an idle session with a background result', async () => {
    const t = await rig()
    const job = makeJob({ sessionId: t.session.id })
    await t.waitFor(job.id)
    t.jobs.emit({ ...job, status: 'running' })
    await tick(10)
    expect(t.resumes).toHaveLength(0)
    await t.finish(job)
    expect((await t.sessions.get(t.session.id))?.state.waitingOn).toEqual([])
    expect(t.resumes).toHaveLength(1)
    expect(t.resumes[0]?.prompt).toContain('<background-result')
    expect(t.resumes[0]?.prompt).toContain(job.id)
    expect(t.resumes[0]?.note).toBe('Resumed: Rendering Launch video finished')
  })

  it('AC-30 jobs ending during a running turn give one resume after it, with all of them', async () => {
    const t = await rig()
    const a = makeJob({ sessionId: t.session.id, label: 'Render A' })
    const b = makeJob({ sessionId: t.session.id, label: 'Render B' })
    await t.waitFor(a.id, b.id)
    t.running.add(t.session.id)
    await t.finish(a)
    await t.finish(b, 'failed')
    expect(t.resumes).toHaveLength(0)
    expect((await t.sessions.get(t.session.id))?.state.waitingOn).toEqual([])
    t.endTurn(t.session.id)
    await tick(10)
    expect(t.resumes).toHaveLength(1)
    expect(t.resumes[0]?.prompt).toContain(a.id)
    expect(t.resumes[0]?.prompt).toContain(b.id)
  })

  it('AC-31 a job nobody waits on marks the session needs-you and unread, without a turn', async () => {
    const t = await rig()
    await t.finish(makeJob({ sessionId: t.session.id, waitedOn: false }))
    expect(t.resumes).toHaveLength(0)
    expect(await t.sessions.get(t.session.id)).toMatchObject({ status: 'needs-you', unread: true })
    expect(statuses(t.bus, t.session.id)).toEqual(['needs-you'])
    expect(t.bus.changed).toBeGreaterThan(0)
  })

  it('AC-31 a waited job missing from waitingOn also only marks needs-you, after a running turn', async () => {
    const t = await rig()
    t.running.add(t.session.id)
    await t.finish(makeJob({ sessionId: t.session.id, waitedOn: true }))
    expect(statuses(t.bus, t.session.id)).toEqual([])
    t.endTurn(t.session.id)
    await tick(10)
    expect(t.resumes).toHaveLength(0)
    expect(await t.sessions.get(t.session.id)).toMatchObject({ status: 'needs-you', unread: true })
  })

  it('AC-31 a job nobody waits on only marks unread while another waited job keeps the session working', async () => {
    const t = await rig()
    const pending = makeJob({ sessionId: t.session.id })
    await t.waitFor(pending.id)
    await t.sessions.update(t.session.id, { status: 'working' })
    await t.finish(makeJob({ sessionId: t.session.id, waitedOn: false }))
    expect(t.resumes).toHaveLength(0)
    expect(await t.sessions.get(t.session.id)).toMatchObject({ status: 'working', unread: true })
  })

  it('AC-32 ignores non-terminal changes and a job seen ending twice', async () => {
    const t = await rig()
    const job = makeJob({ sessionId: t.session.id })
    await t.waitFor(job.id)
    t.jobs.emit({ ...job, status: 'running', progress: 0.5 })
    await t.finish(job)
    await t.finish(job)
    expect(t.resumes).toHaveLength(1)
    expect(['done', 'failed', 'cancelled', 'interrupted'].every((s) => isTerminal({ status: s as Job['status'] }))).toBe(true)
    expect(isTerminal({ status: 'running' })).toBe(false)
  })
})
