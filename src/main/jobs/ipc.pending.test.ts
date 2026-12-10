import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { jobsContract, JobSummary } from '@shared/ipc/harness/contract-jobs'
import { jobsHandlers } from '../ipc/harness/handlers/jobs'
import { controlledRunner, sessionA, sessionB, setupQueue, spec, waitFor } from './test-kit'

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

describe('AC-25 jobs handlers call the queue and strip payloads', () => {
  it('lists, gets, cancels and retries through the queue', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner])
    const h = jobsHandlers(queue)
    const a = await queue.enqueue(spec())
    await queue.enqueue(spec({ sessionId: sessionB }))
    const all = await h['jobs:list']({})
    expect(all).toHaveLength(2)
    for (const j of all) {
      expect(jobsContract['jobs:list'].output.parse([j])).toHaveLength(1)
      expect('payload' in j).toBe(false)
    }
    expect(await h['jobs:list']({ sessionId: sessionA })).toHaveLength(1)
    expect((await h['jobs:get']({ jobId: a.job.id }))?.id).toBe(a.job.id)
    expect(await h['jobs:get']({ jobId: randomUUID() })).toBeNull()
    await waitFor(() => runner.calls.length === 1)
    runner.calls[0]?.fail(new Error('boom'))
    await waitFor(async () => (await queue.get(a.job.id))?.status === 'failed')
    const retried = await h['jobs:retry']({ jobId: a.job.id })
    expect(retried.id).not.toBe(a.job.id)
    expect(retried.retryOf).toBe(a.job.id)
    expect('payload' in retried).toBe(false)
    expect((await h['jobs:cancel']({ jobId: retried.id })).status).toBe('cancelled')
  })
})
