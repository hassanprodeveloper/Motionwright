import { describe, expect, it } from 'vitest'
import { request } from './contract-suite'
import { createFakeRenderer } from './fake'
import { createRenderQueue } from './queue'
import type { JobUpdate } from './queue'

const job = async () => {
  const { compositionDir, outFile, stage, footage } = await request()
  return { compositionDir, outFile, stage, footage }
}

describe('render queue', () => {
  it('runs a job to done and reports running progress', async () => {
    const q = createRenderQueue(createFakeRenderer([{ progress: 0.5, stage: 'Capturing' }]))
    const updates: JobUpdate[] = []
    const out = await q.run('a', await job(), (u) => updates.push(u))
    expect(out.state).toBe('done')
    expect(updates).toContainEqual({ state: 'running', fraction: 0.5, stage: 'Capturing' })
  })

  it('reports a failed render with its error', async () => {
    const q = createRenderQueue(createFakeRenderer([{ fail: 'bad script' }]))
    expect(await q.run('a', await job(), () => undefined)).toEqual({
      state: 'failed',
      error: 'bad script',
    })
  })

  it('runs one job at a time and tells the second it is queued', async () => {
    const q = createRenderQueue(createFakeRenderer([{ hang: true }]))
    const second: JobUpdate[] = []
    const first = q.run('a', await job(), () => undefined)
    const next = q.run('b', await job(), (u) => second.push(u))
    await new Promise((r) => setTimeout(r, 20))
    expect(second).toEqual([{ state: 'queued' }])
    q.cancel('a')
    expect((await first).state).toBe('cancelled')
    await new Promise((r) => setTimeout(r, 20))
    expect(second.at(-1)?.state).toBe('running')
    q.cancel('b')
    expect((await next).state).toBe('cancelled')
  })

  it('cancels a queued job without ever running it', async () => {
    const q = createRenderQueue(createFakeRenderer([{ hang: true }]))
    const first = q.run('a', await job(), () => undefined)
    const queued: JobUpdate[] = []
    const next = q.run('b', await job(), (u) => queued.push(u))
    q.cancel('b')
    expect((await next).state).toBe('cancelled')
    expect(queued.every((u) => u.state === 'queued')).toBe(true)
    q.cancel('a')
    await first
  })

  it('cancelAll stops the running job and drops the queue', async () => {
    const q = createRenderQueue(createFakeRenderer([{ hang: true }]))
    const a = q.run('a', await job(), () => undefined)
    const b = q.run('b', await job(), () => undefined)
    q.cancelAll()
    expect([(await a).state, (await b).state]).toEqual(['cancelled', 'cancelled'])
  })

  it('is idle after a job ends so the next one starts', async () => {
    const q = createRenderQueue(createFakeRenderer([]))
    expect((await q.run('a', await job(), () => undefined)).state).toBe('done')
    expect((await q.run('b', await job(), () => undefined)).state).toBe('done')
    expect(q.isBusy('a')).toBe(false)
  })
})
