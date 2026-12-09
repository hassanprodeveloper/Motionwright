import type { StorageUsage } from '@shared/storage'

const TTL_MS = 60_000

type Deps = {
  measure: () => Promise<Omit<StorageUsage, 'freeBytes'>>
  freeBytes: () => Promise<number>
  now: () => number
}

/** Sizes are computed on request and kept in memory for 60 seconds (spec 016, decision 8). Free space is never cached. */
export function createUsageCache({ measure, freeBytes, now }: Deps) {
  let cached: { at: number; value: Promise<Omit<StorageUsage, 'freeBytes'>> } | undefined
  return {
    get: async (): Promise<StorageUsage> => {
      if (!cached || now() - cached.at >= TTL_MS) {
        const value = measure()
        cached = { at: now(), value }
        value.catch(() => {
          if (cached?.value === value) cached = undefined
        })
      }
      return { ...(await cached.value), freeBytes: await freeBytes() }
    },
    invalidate: (): void => {
      cached = undefined
    },
  }
}
