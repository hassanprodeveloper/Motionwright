import { describe, expect, it } from 'vitest'
import { mergeListed, titlesOf, upsertJob } from './live'
import { job, S1 } from './test-jobs'

describe('live queue helpers', () => {
  it('upsertJob replaces a job with the same id and adds a new one', () => {
    const a = job()
    const b = job()
    const running = { ...a, status: 'running' as const }
    expect(upsertJob([a, b], running)).toEqual([running, b])
    expect(upsertJob([a], b)).toEqual([a, b])
  })

  it('mergeListed lets jobs pushed during the first list win over listed copies', () => {
    const a = job()
    const pushed = { ...a, status: 'done' as const }
    const c = job()
    expect(mergeListed([a], [pushed, c])).toEqual([pushed, c])
  })

  it('titlesOf maps session ids to titles', () => {
    const now = '2026-12-11T10:00:00.000Z'
    expect(
      titlesOf([{ id: S1, title: 'Launch video', status: 'idle', unread: false, updatedAt: now }]),
    ).toEqual({ [S1]: 'Launch video' })
  })
})
