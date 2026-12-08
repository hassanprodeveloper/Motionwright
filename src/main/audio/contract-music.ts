import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Music, MusicRequest } from './music-port'
import { readWav } from './wav'

/** The contract every Music adapter must pass (ADR 0003: one contract suite per port). */
export function runMusicContract(name: string, make: () => Music): void {
  describe(`Music contract: ${name}`, () => {
    const run = async (over: Partial<MusicRequest> = {}) => {
      const dir = await mkdtemp(join(tmpdir(), 'mw-music-'))
      const outFile = join(dir, 'music.wav')
      const result = await make().generate({ seconds: 4, mood: 'calm', seed: 7, outFile, ...over })
      return { result, bytes: await readFile(result.file) }
    }

    it('writes a WAV file of exactly the requested length', async () => {
      for (const seconds of [1, 4.5]) {
        const { bytes } = await run({ seconds })
        expect(readWav(bytes).seconds).toBeCloseTo(seconds, 2)
      }
    })

    it('is deterministic for the same seed and differs for another seed', async () => {
      const a = await run({ seed: 1 })
      const b = await run({ seed: 1 })
      const c = await run({ seed: 2 })
      expect(a.bytes.equals(b.bytes)).toBe(true)
      expect(a.bytes.equals(c.bytes)).toBe(false)
    })

    it('writes to the file it was given', async () => {
      const dir = await mkdtemp(join(tmpdir(), 'mw-music-'))
      const outFile = join(dir, 'chosen.wav')
      const { file } = await make().generate({ seconds: 1, mood: 'upbeat', seed: 3, outFile })
      expect(file).toBe(outFile)
    })
  })
}
