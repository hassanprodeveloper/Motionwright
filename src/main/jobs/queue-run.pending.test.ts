import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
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
import { PROGRESS_THROTTLE_MS } from './throttle'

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

describe('AC-11 a saved payload that no longer fits fails before running', () => {
  it('marks failed with a clear error and never calls the runner', async () => {
    // The schema got stricter after the job was saved (an app update between enqueue and run).
    const changed = {
      ...controlledRunner(),
      payload: z.object({ name: z.string(), size: z.number() }),
    }
    const { queue, store, clock } = await setupQueue([changed])
    const id = randomUUID()
    const createdAt = new Date(clock.now()).toISOString()
    await store.save({ ...spec(), id, status: 'queued', createdAt })
    await queue.recover()
    await waitFor(async () => (await store.get(id))?.status === 'failed')
    expect(changed.calls).toHaveLength(0)
    expect((await store.get(id))?.error).toMatch(/input/i)
  })
})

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
    ctx?.report({ progress: 0.4 })
    await waitFor(async () => (await queue.get(job.id))?.progress === 0.4)
    expect(changes.length - before).toBe(2)
    expect((await queue.get(job.id))?.step).toBe('Voice is being generated')
  })
})
