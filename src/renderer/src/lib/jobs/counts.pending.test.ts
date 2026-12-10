import { describe, expect, it } from 'vitest'
import { failedBadgeText, queueButtonLabel, queueCounts } from './counts'
import { at, job, S1, S2 } from './test-jobs'

describe('AC-32 queue button counts and failure highlight', () => {
  it('counts running and waiting jobs', () => {
    const c = queueCounts([job({ status: 'running' }), job(), job(), job({ status: 'done' })])
    expect(c).toEqual({ running: 1, queued: 2, failed: 0 })
    expect(queueButtonLabel(c)).toBe('1 running · 2 waiting')
    expect(queueButtonLabel({ running: 0, queued: 0, failed: 0 })).toBe('Queue')
    expect(queueButtonLabel({ running: 0, queued: 2, failed: 0 })).toBe('2 waiting')
  })

  it('highlights only failures that ended after the sheet was last opened', () => {
    const jobs = [
      job({ status: 'failed', endedAt: at(5) }),
      job({ status: 'interrupted', endedAt: at(15) }),
      job({ status: 'failed', endedAt: at(25) }),
    ]
    expect(queueCounts(jobs).failed).toBe(3)
    expect(queueCounts(jobs, at(10)).failed).toBe(2)
    expect(failedBadgeText({ running: 0, queued: 0, failed: 2 })).toBe('2 failed')
    expect(failedBadgeText({ running: 0, queued: 0, failed: 0 })).toBe('')
  })

  it('treats S1 and S2 jobs the same (the queue is global)', () => {
    expect(queueCounts([job({ sessionId: S1 }), job({ sessionId: S2 })]).queued).toBe(2)
  })
})
