import { existsSync } from 'node:fs'
import { rm, writeFile } from 'node:fs/promises'
import { checkCloneRequest } from './clone-check'
import { CloneError, takeFile } from './clone-port'
import type { CloneResult, CloneVoicePort } from './clone-port'
import { encodeWav } from './wav'

/** The rate every cleaned line has, so the fake runs through the whole narration pipeline. */
const RATE = 44100
const SECONDS_PER_WORD = 0.35

/** Speaks nothing: a deterministic tone per (text, seed), 0.35 s per word. Honours cancel and progress. */
export function createFakeClone(): CloneVoicePort {
  return {
    name: 'fake',
    status: async () => ({ installed: true, healthy: true }),
    speak: async (r) => {
      await checkCloneRequest(r)
      const total = r.lines.length * r.takes
      const result: CloneResult = { lines: [] }
      const written: string[] = []
      let done = 0
      try {
        for (const line of r.lines) {
          const takes: CloneResult['lines'][number]['takes'] = []
          for (let take = 1; take <= r.takes; take += 1) {
            if (r.signal?.aborted) throw new CloneError('Cancelled', 'Speaking was cancelled.')
            const seed = r.seed + take
            const seconds = line.text.trim().split(/\s+/).length * SECONDS_PER_WORD
            const samples = new Float32Array(Math.round(seconds * RATE))
            for (let i = 0; i < samples.length; i += 1)
              samples[i] = 0.1 * Math.sin(i / (6 + (seed % 5)))
            const file = takeFile(r.outDir, line.id, take)
            const reused = r.keep === true && existsSync(file)
            if (!reused) {
              await writeFile(file, encodeWav(samples, RATE))
              written.push(file)
            }
            takes.push({ file, seconds, seed })
            done += 1
            r.onProgress?.({ lineId: line.id, take, done, total, seconds, reused })
          }
          result.lines.push({ id: line.id, takes })
        }
        return result
      } catch (error) {
        if (!r.keep) await Promise.all(written.map((f) => rm(f, { force: true })))
        throw error
      }
    },
  }
}
