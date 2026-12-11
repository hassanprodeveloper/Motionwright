import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createSessionStore } from '../../sessions/store'
import { startAutoResume } from './auto-resume'
import { createFakeJobs, createRecordingBus, makeJob } from './test-fakes'
import { createFakeRunner as fakeRunner } from './test-runner'

/** Spec 054 AC-14: a job re-queued by recovery can end during boot, before auto-resume subscribes. */
async function boot(endedAt: string, status: 'done' | 'interrupted', bootedAt?: number) {
  const sessions = createSessionStore(await mkdtemp(join(tmpdir(), 'mw-fresh-')))
  const jobs = createFakeJobs()
  const r = fakeRunner()
  const s = await sessions.create('Chat')
  const job = {
    ...makeJob({ sessionId: s.id, status }),
    endedAt,
    result: { summary: 'Voiceover ok', handles: [] },
  }
  jobs.put(job)
  await sessions.update(s.id, { status: 'working', state: { ...s.state, waitingOn: [job.id] } })
  const auto = await startAutoResume({
    jobs,
    sessions,
    runner: r.runner,
    bus: createRecordingBus(),
    now: () => 1,
    newId: () => 'id',
    ...(bootedAt !== undefined ? { bootedAt } : {}),
  })
  await auto.settled()
  return { r, session: await sessions.get(s.id) }
}

describe('auto-resume: jobs that end during boot', () => {
  it('resumes the chat with the result when the waited job ended after this run started', async () => {
    const { r, session } = await boot(
      '2026-12-11T10:00:05.000Z',
      'done',
      Date.parse('2026-12-11T10:00:00Z'),
    )
    expect(r.resumes).toHaveLength(1)
    expect(session?.state.waitingOn).toEqual([])
    expect(session?.status).not.toBe('needs-you')
  })

  it('keeps AC-37 for a job that ended before this run started', async () => {
    const { r, session } = await boot(
      '2026-12-11T09:00:00.000Z',
      'done',
      Date.parse('2026-12-11T10:00:00Z'),
    )
    expect(r.resumes).toHaveLength(0)
    expect(session?.status).toBe('needs-you')
  })

  it('keeps AC-37 for an interrupted job even when it ended in this run', async () => {
    const { r, session } = await boot(
      '2026-12-11T10:00:05.000Z',
      'interrupted',
      Date.parse('2026-12-11T10:00:00Z'),
    )
    expect(r.resumes).toHaveLength(0)
    expect(session?.status).toBe('needs-you')
  })
})
