import { describe, expect, it } from 'vitest'
import { jobsContract, JobSummary } from '@shared/ipc/harness/contract-jobs'

describe('AC-24 jobs IPC contract', () => {
  it('has exactly jobs:list, jobs:get, jobs:cancel and jobs:retry', () => {
    expect(Object.keys(jobsContract).sort()).toEqual([
      'jobs:cancel',
      'jobs:get',
      'jobs:list',
      'jobs:retry',
    ])
  })

  it('job summaries carry no payload', () => {
    const shape = Object.keys(JobSummary.shape)
    expect(shape).not.toContain('payload')
    expect(shape).toEqual(
      expect.arrayContaining(['id', 'sessionId', 'label', 'status', 'step', 'progress']),
    )
  })

  it('validates ids as uuids', () => {
    expect(jobsContract['jobs:cancel'].input.safeParse({ jobId: 'x' }).success).toBe(false)
    expect(jobsContract['jobs:list'].input.safeParse({}).success).toBe(true)
  })
})
