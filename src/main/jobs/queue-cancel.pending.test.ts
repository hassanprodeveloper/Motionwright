import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import type { JobQueueError } from './errors'
import { controlledRunner, okResult, setupQueue, spec, waitFor } from './test-kit'

describe('AC-12 cancelling a queued job', () => {
  it('marks it cancelled with endedAt and never runs it', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner])
    await queue.enqueue(spec())
    const { job } = await queue.enqueue(spec())
    const cancelled = await queue.cancel(job.id)
    expect(cancelled.status).toBe('cancelled')
    expect(cancelled.endedAt).toBeDefined()
    runner.calls[0]?.finish(okResult())
    await queue.idle()
    expect(runner.calls).toHaveLength(1)
  })
})

describe('AC-13 cancelling a running job', () => {
  it('aborts the runner signal and marks cancelled at once', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner])
    const { job } = await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    const cancelled = await queue.cancel(job.id)
    expect(cancelled.status).toBe('cancelled')
    expect(runner.calls[0]?.ctx.signal.aborted).toBe(true)
  })

  it('ignores a result or error the runner returns after the abort', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner])
    const a = await queue.enqueue(spec())
    const b = await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    await queue.cancel(a.job.id)
    runner.calls[0]?.finish(okResult())
    await waitFor(() => runner.calls.length === 2)
    await queue.cancel(b.job.id)
    runner.calls[1]?.fail(new Error('killed'))
    await queue.idle()
    expect((await queue.get(a.job.id))?.status).toBe('cancelled')
    expect((await queue.get(a.job.id))?.result).toBeUndefined()
    expect((await queue.get(b.job.id))?.status).toBe('cancelled')
  })

  it('keeps the lane slot until the cancelled runner settles (within the grace time)', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner])
    const a = await queue.enqueue(spec())
    await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    await queue.cancel(a.job.id)
    await queue.idle()
    expect(runner.calls).toHaveLength(1)
    runner.calls[0]?.fail(new Error('aborted'))
    await waitFor(() => runner.calls.length === 2)
  })
})

describe('AC-14 cancel is idempotent', () => {
  it('pushes the first cancel as a change', async () => {
    const { queue, changes } = await setupQueue([controlledRunner()])
    await queue.enqueue(spec())
    const { job } = await queue.enqueue(spec())
    await queue.cancel(job.id)
    expect(changes.at(-1)).toMatchObject({ id: job.id, status: 'cancelled' })
  })

  it('returns a finished job unchanged and pushes no change', async () => {
    const runner = controlledRunner()
    const { queue, changes } = await setupQueue([runner])
    const { job } = await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    runner.calls[0]?.finish(okResult())
    await waitFor(async () => (await queue.get(job.id))?.status === 'done')
    const before = changes.length
    const saved = await queue.get(job.id)
    expect(await queue.cancel(job.id)).toEqual(saved)
    expect(await queue.cancel(job.id)).toEqual(saved)
    expect(await queue.get(job.id)).toEqual(saved)
    expect(changes.length).toBe(before)
  })

  it('cancelling twice gives cancelled both times and pushes one change', async () => {
    const { queue, changes } = await setupQueue([controlledRunner()])
    const { job } = await queue.enqueue(spec())
    const first = await queue.cancel(job.id)
    const before = changes.length
    expect(await queue.cancel(job.id)).toEqual(first)
    expect(changes.length).toBe(before)
  })

  it('throws not-found for an unknown id', async () => {
    const { queue } = await setupQueue([controlledRunner()])
    const err = await queue.cancel(randomUUID()).catch((e: unknown) => e)
    expect((err as JobQueueError).code).toBe('not-found')
  })
})
