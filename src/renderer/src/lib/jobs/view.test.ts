import { describe, expect, it } from 'vitest'
import type { JobStatus } from '@shared/jobs'
import { jobsAhead, orderJobs, RECENT_FINISHED_SHOWN } from './order'
import { DELETED_SESSION_TITLE, jobRows } from './rows'
import { at, job, S2, titles } from './test-jobs'
import { percent, statusTone, statusWord, waitingText } from './words'

describe('AC-29 sheet order: running, then waiting in line, then recent finished', () => {
  it('orders running by start, queued by creation, finished newest first', () => {
    const q2 = job({ createdAt: at(20) })
    const q1 = job({ createdAt: at(10) })
    const r = job({ status: 'running', createdAt: at(5), startedAt: at(6) })
    const oldDone = job({ status: 'done', endedAt: at(30) })
    const newFail = job({ status: 'failed', endedAt: at(40) })
    expect(orderJobs([oldDone, q2, newFail, q1, r]).map((j) => j.id)).toEqual(
      [r, q1, q2, newFail, oldDone].map((j) => j.id),
    )
  })

  it(`keeps at most ${RECENT_FINISHED_SHOWN} finished jobs`, () => {
    const done = Array.from({ length: 30 }, (_, i) => job({ status: 'done', endedAt: at(i) }))
    const out = orderJobs([...done, job()])
    expect(out).toHaveLength(RECENT_FINISHED_SHOWN + 1)
    expect(out[1]?.endedAt).toBe(at(29))
  })

  it('counts jobs ahead in the same lane only', () => {
    const running = job({ status: 'running', startedAt: at(1) })
    const first = job({ createdAt: at(2) })
    const second = job({ createdAt: at(3) })
    const otherLane = job({ lane: 'still', createdAt: at(1) })
    const all = [running, first, second, otherLane]
    expect(jobsAhead(first, all)).toBe(1)
    expect(jobsAhead(second, all)).toBe(2)
    expect(jobsAhead(otherLane, all)).toBe(0)
    expect(jobsAhead(running, all)).toBe(0)
  })
})

describe('AC-30 status words, waiting text and progress', () => {
  it('uses plain words for every status', () => {
    const words: Record<JobStatus, string> = {
      queued: 'Waiting',
      paused: 'Paused',
      running: 'Running',
      done: 'Done',
      failed: 'Failed',
      cancelled: 'Cancelled',
      interrupted: 'Stopped when the app closed',
    }
    for (const [s, w] of Object.entries(words)) expect(statusWord(s as JobStatus)).toBe(w)
  })

  it('tints only what needs attention', () => {
    expect(statusTone('failed')).toBe('error')
    expect(statusTone('interrupted')).toBe('warning')
    expect(statusTone('running')).toBe('info')
    expect(statusTone('done')).toBe('success')
    expect(statusTone('queued')).toBe('neutral')
    expect(statusTone('cancelled')).toBe('neutral')
  })

  it('says how many jobs are ahead', () => {
    expect(waitingText(1)).toBe('Waiting for 1 job ahead')
    expect(waitingText(3)).toBe('Waiting for 3 jobs ahead')
    expect(waitingText(0)).toBe('Starting soon')
  })

  it('rounds progress to a whole percent', () => {
    expect(percent(0.456)).toBe(46)
    expect(percent(1)).toBe(100)
    expect(percent(undefined)).toBeUndefined()
  })
})

describe('AC-31 rows: session title, detail and actions', () => {
  it('builds rows with titles, details and the allowed actions', () => {
    const running = job({
      status: 'running',
      startedAt: at(1),
      step: 'Voice is being generated',
      progress: 0.5,
    })
    const waiting = job({ sessionId: S2, label: 'Exporting logo', createdAt: at(2) })
    const failed = job({ status: 'failed', error: 'Chrome crashed', endedAt: at(9) })
    const orphan = job({
      sessionId: '33333333-3333-4333-8333-333333333333',
      status: 'interrupted',
      error: 'The app closed.',
      endedAt: at(8),
    })
    const done = job({
      status: 'done',
      endedAt: at(7),
      result: { summary: 'Rendered 30 s MP4.', handles: [] },
    })
    const rows = jobRows([done, orphan, failed, waiting, running], titles)
    expect(rows.map((r) => r.id)).toEqual([running, waiting, failed, orphan, done].map((j) => j.id))
    expect(rows[0]).toMatchObject({
      sessionTitle: 'Launch video',
      detail: 'Voice is being generated',
      percent: 50,
      canCancel: true,
      canRetry: false,
    })
    expect(rows[1]).toMatchObject({
      sessionId: S2,
      sessionTitle: 'Channel logo',
      detail: 'Waiting for 1 job ahead',
      canCancel: true,
      percent: undefined,
    })
    expect(rows[2]).toMatchObject({
      detail: 'Chrome crashed',
      canCancel: false,
      canRetry: true,
      tone: 'error',
    })
    expect(rows[3]).toMatchObject({ sessionTitle: DELETED_SESSION_TITLE, canRetry: false })
    expect(rows[4]).toMatchObject({
      detail: 'Rendered 30 s MP4.',
      canCancel: false,
      canRetry: false,
    })
  })

  it('hides Retry for a job that already has a retry', () => {
    const failed = job({ status: 'failed', error: 'boom', endedAt: at(5) })
    const again = job({ retryOf: failed.id, createdAt: at(6) })
    const rows = jobRows([failed, again], titles)
    expect(rows.find((r) => r.id === failed.id)?.canRetry).toBe(false)
  })

  it('shows "Starting" for a running job that has not reported a step', () => {
    expect(jobRows([job({ status: 'running', startedAt: at(1) })], titles)[0]?.detail).toBe(
      'Starting',
    )
  })
})
