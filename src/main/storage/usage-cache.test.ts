import { describe, expect, it, vi } from 'vitest'
import { createUsageCache } from './usage-cache'
import type { StorageUsage } from '@shared/storage'

const report = (n: number): Omit<StorageUsage, 'freeBytes'> => ({
  categories: { outputs: n, history: 0, working: 0, libraries: 0, trash: 0, modules: 0, other: 0 },
  modules: [],
  generations: [],
  unreadable: 0,
})

describe('usage cache', () => {
  it('reuses a result for 60 seconds, then measures again', async () => {
    let now = 0
    const measure = vi.fn(async () => report(now))
    const cache = createUsageCache({ measure, freeBytes: async () => 777, now: () => now })
    expect((await cache.get()).categories.outputs).toBe(0)
    now = 59_000
    expect((await cache.get()).categories.outputs).toBe(0)
    expect(measure).toHaveBeenCalledTimes(1)
    now = 61_000
    expect((await cache.get()).categories.outputs).toBe(61_000)
    expect(measure).toHaveBeenCalledTimes(2)
  })

  it('always reads free space fresh and includes it', async () => {
    let free = 10
    const cache = createUsageCache({
      measure: async () => report(1),
      freeBytes: async () => free,
      now: () => 0,
    })
    expect((await cache.get()).freeBytes).toBe(10)
    free = 20
    expect((await cache.get()).freeBytes).toBe(20)
  })

  it('measures again after a change', async () => {
    const measure = vi.fn(async () => report(1))
    const cache = createUsageCache({ measure, freeBytes: async () => 1, now: () => 0 })
    await cache.get()
    cache.invalidate()
    await cache.get()
    expect(measure).toHaveBeenCalledTimes(2)
  })

  it('shares one measurement between simultaneous calls', async () => {
    const measure = vi.fn(async () => report(1))
    const cache = createUsageCache({ measure, freeBytes: async () => 1, now: () => 0 })
    await Promise.all([cache.get(), cache.get()])
    expect(measure).toHaveBeenCalledTimes(1)
  })
})
