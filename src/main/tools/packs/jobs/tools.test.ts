import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { jobsCancel } from './cancel'
import { describeJob, STATUS_LIST_MAX, statusSummary } from './format'
import { jobsStatus } from './status'
import { fakeJobs, job, toolContext } from './test-kit'

const me = randomUUID()
const other = randomUUID()
const handle = { outputId: randomUUID(), versionId: 'v2' }

describe('AC-27 jobs_status shows this chat’s jobs only', () => {
  it('describes a running job with step and percent, a queued one with jobs ahead, a failed one with its error', () => {
    const running = job({ status: 'running', step: 'Capturing frames', progress: 0.456 })
    expect(describeJob(running)).toMatch(/running.*Capturing frames.*46%/)
    expect(describeJob(job(), 2)).toMatch(/queued.*2 ahead/)
    expect(describeJob(job({ status: 'failed', error: 'Chrome crashed' }))).toMatch(
      /failed.*Chrome crashed/,
    )
    expect(describeJob(running)).toContain(running.id)
  })

  it('lists active jobs first and caps the list', () => {
    const done = Array.from({ length: 12 }, (_, i) =>
      job({
        sessionId: me,
        status: 'done',
        label: `Old ${i}`,
        endedAt: `2026-12-11T09:${String(10 + i)}:00.000Z`,
      }),
    )
    const active = job({ sessionId: me, status: 'running', label: 'Live render' })
    const text = statusSummary([...done, active], [...done, active])
    const lines = text.split('\n').filter((l) => l.trim())
    expect(lines.length).toBeLessThanOrEqual(STATUS_LIST_MAX + 1)
    expect(lines.findIndex((l) => l.includes('Live render'))).toBeLessThan(
      lines.findIndex((l) => l.includes('Old 11')),
    )
    expect(text).not.toContain('Old 0')
    expect(statusSummary([], [])).toBe('No jobs in this chat.')
  })

  it('without jobId lists only this session’s jobs', async () => {
    const mine = job({ sessionId: me, label: 'My render' })
    const theirs = job({ sessionId: other, label: 'Their render' })
    const out = await jobsStatus.run({}, toolContext(me, fakeJobs([mine, theirs])))
    expect(out.status).toBe('ok')
    if (out.status !== 'ok') return
    expect(out.summary).toContain('My render')
    expect(out.summary).not.toContain('Their render')
  })

  it('with jobId returns that job and its output handles', async () => {
    const done = job({
      sessionId: me,
      status: 'done',
      result: { summary: 'Rendered 30 s MP4.', handles: [handle] },
    })
    const out = await jobsStatus.run({ jobId: done.id }, toolContext(me, fakeJobs([done])))
    expect(out).toMatchObject({ status: 'ok', handles: [handle] })
    if (out.status === 'ok') expect(out.summary).toContain('Rendered 30 s MP4.')
  })

  it('errors with a fix for an unknown job or a job of another chat', async () => {
    const theirs = job({ sessionId: other })
    for (const id of [randomUUID(), theirs.id]) {
      const out = await jobsStatus.run({ jobId: id }, toolContext(me, fakeJobs([theirs])))
      expect(out.status).toBe('error')
      if (out.status === 'error') expect(out.fix).toMatch(/jobs_status/)
    }
  })
})

describe('AC-28 jobs_cancel cancels a job of this chat', () => {
  it('cancels a queued or running job and says so', async () => {
    const running = job({ sessionId: me, status: 'running' })
    const jobs = fakeJobs([running])
    const out = await jobsCancel.run({ jobId: running.id }, toolContext(me, jobs))
    expect(jobs.cancelled).toEqual([running.id])
    expect(out.status).toBe('ok')
    if (out.status === 'ok') expect(out.summary).toMatch(/cancel/i)
  })

  it('is a no-op with a clear note for a job that already ended', async () => {
    const done = job({ sessionId: me, status: 'done' })
    const out = await jobsCancel.run({ jobId: done.id }, toolContext(me, fakeJobs([done])))
    expect(out.status).toBe('ok')
    if (out.status === 'ok') expect(out.summary).toMatch(/already/i)
  })

  it('refuses unknown jobs and jobs of other chats without cancelling them', async () => {
    const theirs = job({ sessionId: other, status: 'running' })
    const jobs = fakeJobs([theirs])
    for (const id of [randomUUID(), theirs.id]) {
      expect((await jobsCancel.run({ jobId: id }, toolContext(me, jobs))).status).toBe('error')
    }
    expect(jobs.cancelled).toEqual([])
  })
})
