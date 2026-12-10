import { describe, expect, it } from 'vitest'
import { createTurnLimiter } from './limiter'
import { tick } from './test-fakes'

describe('turn limiter', () => {
  it('AC-24 runs at most max at once and starts waiters in FIFO order across sessions', async () => {
    const limiter = createTurnLimiter(() => 2)
    const started: string[] = []
    const take = (id: string) => limiter.acquire(id).then((release) => (started.push(id), release))
    const a = await take('a')
    await take('b')
    void take('c')
    void take('d')
    await tick()
    expect(started).toEqual(['a', 'b'])
    expect(limiter.waiting()).toEqual(['c', 'd'])
    a()
    a() // releasing twice frees one slot only
    await tick()
    expect(started).toEqual(['a', 'b', 'c'])
    expect(limiter.running()).toBe(2)
  })

  it('AC-24 reads the limit at every acquire; a raised limit serves the oldest waiter first', async () => {
    let max = 1
    const limiter = createTurnLimiter(() => max)
    await limiter.acquire('a')
    const started: string[] = []
    void limiter.acquire('b').then(() => started.push('b'))
    await tick()
    max = 2
    void limiter.acquire('c').then(() => started.push('c'))
    await tick()
    expect(started).toEqual(['b'])
    expect(limiter.waiting()).toEqual(['c'])
  })

  it('AC-25 removes a waiter whose signal aborts, without giving it a slot', async () => {
    const limiter = createTurnLimiter(() => 1)
    const release = await limiter.acquire('a')
    const ctrl = new AbortController()
    const waiting = limiter.acquire('b', ctrl.signal)
    ctrl.abort()
    await expect(waiting).rejects.toMatchObject({ name: 'AbortError' })
    expect(limiter.waiting()).toEqual([])
    release()
    expect(limiter.running()).toBe(0)
  })
})
