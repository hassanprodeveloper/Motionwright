import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  controlledRunner,
  instantRunner,
  noElements,
  noModulePath,
  noOutputs,
  okResult,
  sessionA,
  setupQueue,
  spec,
  waitFor,
} from './test-kit'

describe('AC-8 a started job runs with a parsed payload and its context', () => {
  it('marks the job running and hands the runner payload (with defaults), job, signal and session dir', async () => {
    const runner = controlledRunner()
    const { queue, dataDir, clock } = await setupQueue([runner])
    const { job } = await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    const call = runner.calls[0]
    expect(call?.payload).toEqual({ name: 'poster', frames: 30 })
    expect(call?.ctx.job.id).toBe(job.id)
    expect(call?.ctx.signal.aborted).toBe(false)
    expect(call?.ctx.sessionDir).toBe(join(dataDir, 'sessions', sessionA))
    expect(call?.ctx.dataDir).toBe(dataDir)
    const running = await queue.get(job.id)
    expect(running?.status).toBe('running')
    expect(running?.startedAt).toBe(new Date(clock.now()).toISOString())
    expect(call?.ctx.outputs).toBe(noOutputs)
    expect(call?.ctx.elements).toBe(noElements)
    expect(call?.ctx.modulePath).toBe(noModulePath)
  })

  it('saves running before the runner is called', async () => {
    const seen: (string | undefined)[] = []
    const runner = controlledRunner()
    const { queue, store } = await setupQueue([
      {
        ...runner,
        run: async (payload, ctx) => {
          seen.push((await store.get(ctx.job.id))?.status)
          return runner.run(payload, ctx)
        },
      },
    ])
    await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    expect(seen).toEqual(['running'])
  })
})

describe('AC-9 success saves the result', () => {
  it('marks done with summary, handles, progress 1, endedAt and no step', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner])
    const { job } = await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    runner.calls[0]?.ctx.report({ step: 'Capturing frames', progress: 0.5 })
    const result = okResult()
    runner.calls[0]?.finish(result)
    await waitFor(async () => (await queue.get(job.id))?.status === 'done')
    const done = await queue.get(job.id)
    expect(done?.result).toEqual(result)
    expect(done?.progress).toBe(1)
    expect(done?.step).toBeUndefined()
    expect(done?.endedAt).toBeDefined()
    expect(done?.error).toBeUndefined()
  })
})

describe('AC-10 failures are captured and the lane moves on', () => {
  it('a throwing runner marks the job failed with the message', async () => {
    const { queue } = await setupQueue([
      instantRunner('test.work', 'still', new Error('Chrome crashed')),
    ])
    const { job } = await queue.enqueue(spec())
    await waitFor(async () => (await queue.get(job.id))?.status === 'failed')
    expect((await queue.get(job.id))?.error).toContain('Chrome crashed')
  })

  it('cuts a very long error to 2000 characters', async () => {
    const { queue } = await setupQueue([
      instantRunner('test.work', 'still', new Error('x'.repeat(5000))),
    ])
    const { job } = await queue.enqueue(spec())
    await waitFor(async () => (await queue.get(job.id))?.status === 'failed')
    expect((await queue.get(job.id))?.error?.length).toBeLessThanOrEqual(2000)
  })

  it('an invalid runner result marks the job failed', async () => {
    const bad = { summary: 'ok', handles: [{ outputId: 'not-a-uuid', versionId: 'v1' }] }
    const { queue } = await setupQueue([instantRunner('test.work', 'still', bad)])
    const { job } = await queue.enqueue(spec())
    await waitFor(async () => (await queue.get(job.id))?.status === 'failed')
  })

  it('starts the next job in the lane after a failure', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner])
    await queue.enqueue(spec())
    await queue.enqueue(spec())
    await waitFor(() => runner.calls.length === 1)
    runner.calls[0]?.fail(new Error('boom'))
    await waitFor(() => runner.calls.length === 2)
  })
})
