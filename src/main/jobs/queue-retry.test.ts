import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import type { Job } from '@shared/jobs'
import { MAX_PENDING_JOBS_PER_SESSION } from '@shared/jobs'
import type { JobQueueError } from './errors'
import { controlledRunner, okResult, sessionA, setupQueue, spec, waitFor } from './test-kit'

const saved = (over: Partial<Job>): Job => ({
  id: randomUUID(),
  sessionId: sessionA,
  lane: 'still',
  kind: 'test.work',
  payload: { name: 'poster' },
  label: 'Exporting poster',
  status: 'queued',
  waitedOn: true,
  createdAt: '2026-12-11T09:00:00.000Z',
  ...over,
})

describe('AC-18 retry makes a new job from a failed or interrupted one', () => {
  it('re-queues a failed job under a new id and keeps the old one as history', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner])
    const { job } = await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    runner.calls[0]?.fail(new Error('boom'))
    await waitFor(async () => (await queue.get(job.id))?.status === 'failed')
    const before = await queue.get(job.id)
    const again = await queue.retry(job.id)
    expect(again.id).not.toBe(job.id)
    expect(again.retryOf).toBe(job.id)
    expect(again.status === 'queued' || again.status === 'running').toBe(true)
    expect(again).toMatchObject({
      sessionId: job.sessionId,
      lane: job.lane,
      kind: job.kind,
      payload: job.payload,
      label: job.label,
      waitedOn: job.waitedOn,
    })
    expect(await queue.get(job.id)).toEqual(before)
    await waitFor(() => runner.calls.length === 2)
  })

  it('retries an interrupted job', async () => {
    const { queue, store } = await setupQueue([controlledRunner()])
    const crashed = saved({ status: 'running', startedAt: '2026-12-11T09:00:05.000Z' })
    await store.save(crashed)
    await queue.recover()
    await expect(queue.retry(crashed.id)).resolves.toMatchObject({ retryOf: crashed.id })
  })

  it('refuses done, queued, running and cancelled jobs', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner])
    const running = await queue.enqueue(spec())
    const queued = await queue.enqueue(spec())
    const cancelled = await queue.enqueue(spec())
    await queue.cancel(cancelled.job.id)
    for (const id of [running.job.id, queued.job.id, cancelled.job.id]) {
      const err = await queue.retry(id).catch((e: unknown) => e)
      expect((err as JobQueueError).code).toBe('not-retryable')
    }
  })

  it('refuses a done job and throws not-found for an unknown id', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner])
    const { job } = await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    runner.calls[0]?.finish(okResult())
    await waitFor(async () => (await queue.get(job.id))?.status === 'done')
    const done = await queue.retry(job.id).catch((e: unknown) => e)
    expect((done as JobQueueError).code).toBe('not-retryable')
    const unknown = await queue.retry(randomUUID()).catch((e: unknown) => e)
    expect((unknown as JobQueueError).code).toBe('not-found')
  })

  it('refuses a job whose chat was deleted', async () => {
    const { queue, store } = await setupQueue([controlledRunner()], { deletedSessions: [sessionA] })
    const failed = saved({ status: 'failed', error: 'boom', endedAt: '2026-12-11T09:01:00.000Z' })
    await store.save(failed)
    const err = await queue.retry(failed.id).catch((e: unknown) => e)
    expect((err as JobQueueError).code).toBe('session-deleted')
  })

  it('refuses a job that already has a retry', async () => {
    const { queue, store } = await setupQueue([controlledRunner()])
    const failed = saved({ status: 'failed', error: 'boom', endedAt: '2026-12-11T09:01:00.000Z' })
    await store.save(failed)
    await queue.retry(failed.id)
    const err = await queue.retry(failed.id).catch((e: unknown) => e)
    expect((err as JobQueueError).code).toBe('already-retried')
  })

  it('respects the per-session pending cap', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner])
    const first = await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    runner.calls[0]?.fail(new Error('boom'))
    await waitFor(async () => (await queue.get(first.job.id))?.status === 'failed')
    for (let i = 0; i < MAX_PENDING_JOBS_PER_SESSION; i++) await queue.enqueue(spec())
    const err = await queue.retry(first.job.id).catch((e: unknown) => e)
    expect((err as JobQueueError).code).toBe('pending-cap')
  })
})
