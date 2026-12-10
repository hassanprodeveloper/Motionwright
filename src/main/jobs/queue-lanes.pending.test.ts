import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createJobQueue } from './queue'
import type { DeviceInfo } from './lanes'
import { createRunnerRegistry } from './registry'
import { createJobStore } from './store'
import {
  controlledRunner,
  fakeClock,
  noElements,
  noOutputs,
  okResult,
  sessionB,
  setupQueue,
  spec,
  tmpDataDir,
  waitFor,
} from './test-kit'

describe('AC-4 FIFO per lane within the lane limit', () => {
  it('starts jobs in enqueue order and never runs more than the limit', async () => {
    const runner = controlledRunner()
    const { queue } = await setupQueue([runner], { limits: { still: 2 } })
    const a = await queue.enqueue(spec({ payload: { name: 'a' } }))
    const b = await queue.enqueue(spec({ payload: { name: 'b' } }))
    const c = await queue.enqueue(spec({ payload: { name: 'c' } }))
    const d = await queue.enqueue(spec({ sessionId: sessionB, payload: { name: 'd' } }))
    expect([a.position, b.position, c.position, d.position]).toEqual([0, 0, 1, 2])
    await waitFor(() => runner.calls.length === 2)
    expect((await queue.get(c.job.id))?.status).toBe('queued')
    runner.calls[1]?.finish(okResult())
    await waitFor(() => runner.calls.length === 3)
    expect(runner.calls.map((x) => (x.payload as { name: string }).name)).toEqual(['a', 'b', 'c'])
    const running = (await queue.list()).filter((j) => j.status === 'running')
    expect(running.map((j) => j.id).sort()).toEqual([a.job.id, c.job.id].sort())
  })
})

describe('AC-5 lanes do not block each other', () => {
  it('runs a still and an audio job while a render job is busy', async () => {
    const render = controlledRunner('video.render', 'render')
    const still = controlledRunner('image.export', 'still')
    const audio = controlledRunner('audio.voice', 'audio')
    const { queue } = await setupQueue([render, still, audio])
    await queue.enqueue(spec({ kind: 'video.render', lane: 'render' }))
    const r2 = await queue.enqueue(
      spec({ kind: 'video.render', lane: 'render', sessionId: sessionB }),
    )
    const s = await queue.enqueue(spec({ kind: 'image.export', lane: 'still' }))
    const v = await queue.enqueue(spec({ kind: 'audio.voice', lane: 'audio' }))
    expect([r2.position, s.position, v.position]).toEqual([1, 0, 0])
    await waitFor(() => still.calls.length === 1 && audio.calls.length === 1)
    expect(render.calls).toHaveLength(1)
  })
})

describe('AC-7 lane limits follow the device at each start', () => {
  it('uses laneLimits(device()) when no fixed limits are given and never aborts running jobs', async () => {
    const GB = 1024 ** 3
    let device: DeviceInfo = { cpus: 16, totalMemBytes: 64 * GB, freeMemBytes: 24 * GB }
    const dataDir = await tmpDataDir()
    const runner = controlledRunner()
    const queue = createJobQueue({
      store: createJobStore(dataDir),
      runners: createRunnerRegistry([runner]),
      clock: fakeClock(),
      device: () => device,
      dataDir,
      sessionDir: (id) => join(dataDir, 'sessions', id),
      outputs: noOutputs,
      elements: noElements,
      modulePath: () => Promise.resolve(undefined),
      sessionExists: () => Promise.resolve(true),
    })
    for (const name of ['a', 'b', 'c', 'd'])
      await queue.enqueue(spec({ sessionId: sessionB, payload: { name } }))
    await waitFor(() => runner.calls.length === 3) // high-end: still = 3
    device = { ...device, freeMemBytes: 1 * GB } // still drops to 1
    runner.calls[0]?.finish(okResult())
    await new Promise((r) => setTimeout(r, 30))
    expect(runner.calls).toHaveLength(3)
    expect(runner.calls.slice(1).every((c) => !c.ctx.signal.aborted)).toBe(true)
  })
})
