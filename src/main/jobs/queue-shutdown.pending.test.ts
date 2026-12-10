import { describe, expect, it } from 'vitest'
import type { JobQueueError } from './errors'
import { CANCEL_GRACE_MS } from './queue'
import { controlledRunner, setupQueue, spec, waitFor } from './test-kit'

describe('AC-20 shutdown on app quit', () => {
  it('aborts running jobs, saves them interrupted at once, keeps queued, refuses new jobs', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner])
    const a = await queue.enqueue(spec())
    const b = await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    const done = queue.shutdown()
    await waitFor(() => runner.calls[0]?.ctx.signal.aborted === true)
    await waitFor(async () => (await queue.get(a.job.id))?.status === 'interrupted')
    runner.calls[0]?.fail(new Error('aborted'))
    await done
    await queue.idle()
    expect((await queue.get(b.job.id))?.status).toBe('queued')
    expect(runner.calls).toHaveLength(1)
    const err = await queue.enqueue(spec()).catch((e: unknown) => e)
    expect((err as JobQueueError).code).toBe('closed')
  })

  it('waits for runners to settle, but no longer than the grace time', async () => {
    const runner = controlledRunner()
    const { queue, clock } = await setupQueue([runner])
    await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    let settled = false
    const done = queue.shutdown().then(() => void (settled = true))
    await queue.idle()
    clock.advance(CANCEL_GRACE_MS - 1)
    await queue.idle()
    expect(settled).toBe(false)
    clock.advance(1)
    await done
    expect(settled).toBe(true)
  })
})
