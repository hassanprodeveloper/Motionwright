import { describe, expect, it } from 'vitest'
import { controlledRunner, setupQueue, spec, waitFor } from './test-kit'
import { PROGRESS_THROTTLE_MS } from './throttle'

describe('AC-15 runner reports reach the job, throttled', () => {
  it('saves step and progress and pushes throttled changes', async () => {
    const runner = controlledRunner()
    const { queue, clock, changes } = await setupQueue([runner])
    const { job } = await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    const ctx = runner.calls[0]?.ctx
    const before = changes.length
    ctx?.report({ step: 'Voice is being generated', progress: 0.1 })
    ctx?.report({ progress: 0.2 })
    ctx?.report({ progress: 0.3 })
    clock.advance(PROGRESS_THROTTLE_MS)
    ctx?.report({ progress: 0.4 }) // the window counts from the last passed report (0.1)
    await waitFor(async () => (await queue.get(job.id))?.progress === 0.4)
    await queue.idle()
    expect(changes.length - before).toBe(2)
    expect(changes.slice(before).map((c) => c.progress)).toEqual([0.1, 0.4])
    expect((await queue.get(job.id))?.step).toBe('Voice is being generated')
  })
})
