import { describe, expect, it } from 'vitest'
import { createJobQueue, type JobView } from './queue'

const gate = () => {
  let open: () => void = () => undefined
  const wait = new Promise<void>((r) => (open = r))
  return { wait, open }
}

describe('job queue', () => {
  it('runs at most `limit` jobs of a kind and queues the rest in order', async () => {
    const q = createJobQueue({ voice: 1 })
    const a = gate()
    const order: string[] = []
    const first = q.enqueue('voice', 'g1', async () => {
      order.push('a')
      await a.wait
    })
    const second = q.enqueue('voice', 'g2', async () => void order.push('b'))
    await Promise.resolve()
    expect(q.list().map((j) => j.state)).toEqual(['running', 'queued'])
    a.open()
    await Promise.all([first.done, second.done])
    expect(order).toEqual(['a', 'b'])
    expect(q.list().every((j) => j.state === 'done')).toBe(true)
  })

  it('reports progress and calls the listener on every change', async () => {
    const seen: JobView[] = []
    const q = createJobQueue({ voice: 1 }, (j) => seen.push({ ...j }))
    await q.enqueue('voice', 'g', async (ctx) => ctx.report({ done: 2, total: 5 })).done
    expect(seen.map((j) => j.state)).toEqual(['queued', 'running', 'running', 'done'])
    expect(seen[2]).toMatchObject({ done: 2, total: 5 })
  })

  it('cancels a queued job without running it and aborts a running one', async () => {
    const q = createJobQueue({ voice: 1 })
    let ran = false
    const a = q.enqueue(
      'voice',
      'g1',
      (ctx) =>
        new Promise((_, no) => ctx.signal.addEventListener('abort', () => no(new Error('x')))),
    )
    const b = q.enqueue('voice', 'g2', async () => void (ran = true))
    await Promise.resolve()
    q.cancel(b.id)
    q.cancel(a.id)
    await Promise.all([a.done, b.done])
    expect(ran).toBe(false)
    expect(q.list().map((j) => j.state)).toEqual(['cancelled', 'cancelled'])
  })

  it('records a failure as the job error and never throws from done', async () => {
    const q = createJobQueue({ voice: 1 })
    const j = q.enqueue('voice', 'g', () => Promise.reject(new Error('boom')))
    await j.done
    expect(q.get(j.id)).toMatchObject({ state: 'failed', error: 'boom' })
  })

  it('finds the job of a generation', () => {
    const q = createJobQueue({ voice: 1 })
    const g = gate()
    q.enqueue('voice', 'g1', () => g.wait)
    expect(q.active('voice', 'g1')?.key).toBe('g1')
    expect(q.active('voice', 'other')).toBeUndefined()
    g.open()
  })
})
