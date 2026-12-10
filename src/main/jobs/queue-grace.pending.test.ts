import { describe, expect, it } from 'vitest'
import { CANCEL_GRACE_MS } from './queue'
import { controlledRunner, setupQueue, spec, waitFor } from './test-kit'

describe('AC-34 a runner that ignores abort loses its slot after the grace time', () => {
  it('starts the next job in the lane after the grace time even if the runner never settles', async () => {
    const runner = controlledRunner()
    const { queue, clock } = await setupQueue([runner])
    const stuck = await queue.enqueue(spec())
    await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    await queue.cancel(stuck.job.id)
    clock.advance(CANCEL_GRACE_MS - 1)
    await queue.idle()
    expect(runner.calls).toHaveLength(1)
    clock.advance(1)
    await waitFor(() => runner.calls.length === 2)
    expect((await queue.get(stuck.job.id))?.status).toBe('cancelled')
  })

  it('does not free the slot twice when the late runner finally settles', async () => {
    const runner = controlledRunner()
    const { queue, clock } = await setupQueue([runner])
    const stuck = await queue.enqueue(spec())
    await queue.enqueue(spec())
    await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    await queue.cancel(stuck.job.id)
    clock.advance(CANCEL_GRACE_MS)
    await waitFor(() => runner.calls.length === 2)
    runner.calls[0]?.fail(new Error('aborted at last'))
    await queue.idle()
    expect(runner.calls).toHaveLength(2) // still limit 1: job 3 waits for job 2
  })
})
