import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createSessionStore } from '../../sessions/store'
import { startAutoResume } from './auto-resume'
import { createFakeJobs, createRecordingBus, makeJob } from './test-fakes'
import { createFakeRunner } from './test-runner'

describe('AC-21 a paused chat starts no automatic turn', () => {
  it('a waited job that ends while paused leaves the chat paused, without a resume', async () => {
    const sessions = createSessionStore(await mkdtemp(join(tmpdir(), 'mw-resume-')))
    const jobs = createFakeJobs()
    const r = createFakeRunner()
    const s = await sessions.create('Chat')
    const job = makeJob({ sessionId: s.id })
    await sessions.update(s.id, {
      status: 'paused',
      state: { ...s.state, waitingOn: [job.id], paused: true },
    })
    const auto = await startAutoResume({
      jobs,
      sessions,
      runner: r.runner,
      bus: createRecordingBus(),
      now: () => 1,
      newId: () => 'id',
    })
    jobs.emit({ ...job, status: 'done' })
    await auto.settled()
    expect(r.resumes).toHaveLength(0)
    const after = await sessions.get(s.id)
    expect(after).toMatchObject({ status: 'paused', state: { waitingOn: [] } })
  })
})
