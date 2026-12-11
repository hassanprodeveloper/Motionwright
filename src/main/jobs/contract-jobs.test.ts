import { describe, expect, it } from 'vitest'
import { jobsContract, JobSummary } from '@shared/ipc/harness/contract-jobs'

describe('AC-24 jobs IPC contract', () => {
  it('has the job channels and the pause channels (spec 054)', () => {
    expect(Object.keys(jobsContract).sort()).toEqual([
      'jobs:cancel',
      'jobs:continue',
      'jobs:get',
      'jobs:list',
      'jobs:pause',
      'jobs:pauseAll',
      'jobs:queueState',
      'jobs:resumeAll',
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
