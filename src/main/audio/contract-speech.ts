import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { Word } from '@shared/audio'
import type { Transcriber } from './transcriber-port'
import { encodeWav, readWav } from './wav'

const temp = async (name: string): Promise<string> =>
  join(await mkdtemp(join(tmpdir(), 'mw-speech-')), name)

/** The contract every Transcriber adapter must pass (ADR 0003). `makeAudio` writes a narration to transcribe. */
export function runTranscriberContract(
  name: string,
  make: () => Transcriber,
  makeAudio: (file: string) => Promise<void> = async (f) =>
    writeFile(f, encodeWav(new Float32Array(8000 * 3).fill(0.05), 8000)),
): void {
  describe(`Transcriber contract: ${name}`, () => {
    it('returns ordered words with valid times inside the audio', async () => {
      const file = await temp('narration.wav')
      await makeAudio(file)
      const seconds = readWav(await readFile(file)).seconds
      const words = await make().transcribe(file)
      expect(words.length).toBeGreaterThan(0)
      let before = 0
      for (const w of words) {
        expect(Word.safeParse(w).success).toBe(true)
        expect(w.end).toBeGreaterThanOrEqual(w.start)
        expect(w.start).toBeGreaterThanOrEqual(before - 0.01)
        expect(w.end).toBeLessThanOrEqual(seconds + 0.5)
        before = w.start
      }
    })

    it('fails clearly for a file that is not there', async () => {
      await expect(make().transcribe(await temp('missing.wav'))).rejects.toThrow()
    })
  })
}
