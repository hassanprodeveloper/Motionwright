import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Job } from '@shared/jobs'
import { createSessionStore } from '../../sessions/store'
import { startAutoResume } from './auto-resume'
import { createFakeJobs, createRecordingBus, makeJob, statuses } from './test-fakes'
import { createFakeRunner as fakeRunner } from './test-runner'

async function rig() {
  const sessions = createSessionStore(await mkdtemp(join(tmpdir(), 'mw-resume-')))
  const jobs = createFakeJobs()
  const bus = createRecordingBus()
  const r = fakeRunner()
  const session = await sessions.create('Chat')
  const auto = await startAutoResume({
    jobs,
    sessions,
    runner: r.runner,
    bus,
    now: () => 1,
    newId: () => 'id',
  })
  const waitFor = async (...ids: string[]) =>
    sessions.update(session.id, { state: { ...session.state, waitingOn: ids } })
  const finish = async (job: Job): Promise<void> => {
    jobs.emit({ ...job, status: 'done', result: { summary: `${job.label} ok`, handles: [] } })
    await auto.settled()
  }
  return { sessions, bus, ...r, session, waitFor, finish, auto }
}

describe('auto-resume at boot and quit', () => {
  it('AC-37 jobs interrupted by a restart set needs-you + unread at start, without a resume', async () => {
    const sessions = createSessionStore(await mkdtemp(join(tmpdir(), 'mw-boot-')))
    const jobs = createFakeJobs()
    const bus = createRecordingBus()
    const r = fakeRunner()
    const s = await sessions.create('Chat')
    const job = makeJob({ sessionId: s.id, status: 'interrupted' })
    jobs.put(job)
    await sessions.update(s.id, { status: 'working', state: { ...s.state, waitingOn: [job.id] } })
    await startAutoResume({
      jobs,
      sessions,
      runner: r.runner,
      bus,
      now: () => 1,
      newId: () => 'id',
    })
    expect(r.resumes).toHaveLength(0)
    expect(await sessions.get(s.id)).toMatchObject({
      status: 'needs-you',
      unread: true,
      state: { waitingOn: [] },
    })
    expect(statuses(bus, s.id)).toEqual(['needs-you'])
  })

  it('AC-37 stop() unsubscribes: jobs ending after quit starts are ignored', async () => {
    const t = await rig()
    const job = makeJob({ sessionId: t.session.id })
    await t.waitFor(job.id)
    t.auto.stop()
    await t.finish(job)
    expect(t.resumes).toHaveLength(0)
    expect((await t.sessions.get(t.session.id))?.state.waitingOn).toEqual([job.id])
  })
})

describe('auto-resume and concurrent or deleted sessions', () => {
  it('AC-42 removing a finished job keeps a job a tool adds at the same time', async () => {
    const t = await rig()
    const a = makeJob({ sessionId: t.session.id })
    const b = makeJob({ sessionId: t.session.id })
    await t.waitFor(a.id)
    const add = t.sessions.update(t.session.id, (s) => ({
      state: { ...s.state, waitingOn: [...s.state.waitingOn, b.id] },
    }))
    await Promise.all([t.finish(a), add])
    expect((await t.sessions.get(t.session.id))?.state.waitingOn).toEqual([b.id])
  })

  it('AC-42 a job ending after its session was deleted does nothing', async () => {
    const t = await rig()
    const job = makeJob({ sessionId: t.session.id })
    await t.waitFor(job.id)
    await t.sessions.delete(t.session.id)
    const before = t.bus.events.length
    await t.finish(job)
    await t.finish(makeJob({ sessionId: t.session.id, waitedOn: false }))
    expect(t.resumes).toHaveLength(0)
    expect(t.bus.events.length).toBe(before)
    expect(await t.sessions.get(t.session.id)).toBeUndefined()
  })
})
