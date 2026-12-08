import { writeFile } from 'node:fs/promises'
import type { Thumbnailer } from './thumbnail'

export type FakeThumbnailer = Thumbnailer & { calls: { video: string; out: string }[] }

/** Writes a tiny stand-in file, or reports failure when `fails` is true. Records every call. */
export function createFakeThumbnailer(fails = false): FakeThumbnailer {
  const calls: FakeThumbnailer['calls'] = []
  return {
    calls,
    make: async (video, out) => {
      calls.push({ video, out })
      if (fails) return false
      await writeFile(out, 'jpg')
      return true
    },
  }
}
