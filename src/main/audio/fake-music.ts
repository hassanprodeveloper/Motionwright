import { writeFile } from 'node:fs/promises'
import type { Music } from './music-port'
import { encodeWav } from './wav'

const RATE = 8000

/** A quiet seed-dependent tone of the right length, for tests and demos. */
export function createFakeMusic(): Music {
  return {
    name: 'fake',
    generate: async ({ seconds, seed, outFile }) => {
      const n = Math.round(seconds * RATE)
      const samples = new Float32Array(n)
      for (let i = 0; i < n; i += 1)
        samples[i] = 0.1 * Math.sin((i / RATE) * 2 * Math.PI * (200 + seed))
      await writeFile(outFile, encodeWav(samples, RATE))
      return { file: outFile }
    },
  }
}
