import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import type { Job } from '@shared/jobs'
import { jobsContract } from '@shared/ipc/harness/contract-jobs'
import { jobsHandlers } from '../ipc/harness/handlers/jobs'
import { controlledRunner, sessionA, sessionB, setupQueue, spec, waitFor } from './test-kit'

describe('AC-25 jobs handlers call the queue and strip payloads', () => {
  it('lists, gets, cancels and retries through the queue', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner])
    const tracked: Job[] = []
    const h = jobsHandlers({ queue, afterRetry: (j) => void tracked.push(j), log: () => undefined })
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
    // B1: the hook gets the new (waited-on) job so W2's trackJob makes the session resume.
    expect(tracked.map((j) => [j.id, j.retryOf, j.waitedOn])).toEqual([
      [retried.id, a.job.id, true],
    ])
    expect((await h['jobs:cancel']({ jobId: retried.id })).status).toBe('cancelled')
  })
})

describe('AC-25 afterRetry is called only for a retry that happened', () => {
  it('is not called when the queue refuses the retry', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner])
    const tracked: Job[] = []
    const h = jobsHandlers({ queue, afterRetry: (j) => void tracked.push(j), log: () => undefined })
    const running = await queue.enqueue(spec())
    await expect(h['jobs:retry']({ jobId: running.job.id })).rejects.toMatchObject({
      code: 'not-retryable',
    })
    await waitFor(() => runner.calls.length === 1)
    runner.calls[0]?.fail(new Error('boom'))
    await waitFor(async () => (await queue.get(running.job.id))?.status === 'failed')
    await h['jobs:retry']({ jobId: running.job.id })
    await expect(h['jobs:retry']({ jobId: running.job.id })).rejects.toMatchObject({
      code: 'already-retried',
    })
    expect(tracked).toHaveLength(1)
  })

  it('still returns the new job, logs, and keeps the job when the hook throws', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner])
    const logged: string[] = []
    const h = jobsHandlers({
      queue,
      afterRetry: () => Promise.reject(new Error('trackJob failed')),
      log: (message, error) => void logged.push(`${message}: ${String(error)}`),
    })
    const a = await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    runner.calls[0]?.fail(new Error('boom'))
    await waitFor(async () => (await queue.get(a.job.id))?.status === 'failed')
    const retried = await h['jobs:retry']({ jobId: a.job.id })
    expect(retried.retryOf).toBe(a.job.id)
    expect((await queue.get(retried.id))?.status).not.toBe('cancelled')
    expect(logged.join('\n')).toContain('trackJob failed')
  })
})
