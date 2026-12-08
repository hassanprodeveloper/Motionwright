import { describe, expect, it } from 'vitest'
import { stillJob } from './contract-suite'
import { createFakeStillExporter } from './fake'
import { createStillQueue } from './queue'

describe('still queue', () => {
  it('runs an export and reports progress', async () => {
    const q = createStillQueue(createFakeStillExporter('normal'))
    const seen: unknown[] = []
    const req = await stillJob('slider')
    const out = await q.run('g', req, (u) => seen.push(u))
    expect(out).toMatchObject({ state: 'done', output: 'slide-01.png' })
    expect(seen).toContainEqual({ state: 'running', index: 2, total: 2 })
    expect(q.isBusy('g')).toBe(false)
  })

  it('reports a failure', async () => {
    const q = createStillQueue(createFakeStillExporter('failing'))
    const req = await stillJob('image')
    expect(await q.run('g', req, () => undefined)).toMatchObject({ state: 'failed' })
  })

  it('queues a second job and cancels a running one', async () => {
    const q = createStillQueue(createFakeStillExporter('hanging'))
    const a = await stillJob('image')
    const b = await stillJob('image')
    const seen: unknown[] = []
    const first = q.run('g1', a, () => undefined)
    const second = q.run('g2', b, (u) => seen.push(u))
    await new Promise((r) => setTimeout(r, 30))
    expect(q.isBusy('g1') && q.isBusy('g2')).toBe(true)
    expect(seen).toContainEqual({ state: 'queued' })
    q.cancel('g1')
    expect(await first).toEqual({ state: 'cancelled' })
    q.cancelAll()
    expect(await second).toEqual({ state: 'cancelled' })
  })
})
