import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { Word } from '@shared/audio'
import { splitSentences } from './sentences'
import type { Transcriber } from './transcriber-port'
import type { Voice } from './voice-port'
import { encodeWav, readWav } from './wav'

const SCRIPT = 'Welcome to the show. Today we talk about captions. Thanks for watching.'
const temp = async (name: string): Promise<string> =>
  join(await mkdtemp(join(tmpdir(), 'mw-speech-')), name)

/** The contract every Voice adapter must pass (ADR 0003). */
export function runVoiceContract(name: string, make: () => Voice, voiceId = 'af_heart'): void {
  describe(`Voice contract: ${name}`, () => {
    const speak = async (text = SCRIPT, speed = 1) => {
      const outFile = await temp('voice.wav')
      return make().speak({ text, voiceId, speed, outFile })
    }

    it('writes a WAV whose length matches what it reports', async () => {
      const r = await speak()
      expect(r.seconds).toBeGreaterThan(1)
      expect(readWav(await readFile(r.file)).seconds).toBeCloseTo(r.seconds, 0)
    })

    it('reports each sentence once, in order, inside the audio', async () => {
      const r = await speak()
      expect(r.sentences.map((s) => s.text)).toEqual(splitSentences(SCRIPT))
      let before = -1
      for (const s of r.sentences) {
        expect(s.start).toBeGreaterThanOrEqual(before)
        expect(s.end).toBeGreaterThan(s.start)
        expect(s.end).toBeLessThanOrEqual(r.seconds + 0.01)
        before = s.end
      }
    })

    it('speaks faster at a higher speed', async () => {
      expect((await speak(SCRIPT, 1.5)).seconds).toBeLessThan((await speak(SCRIPT, 1)).seconds)
    })

    it('rejects a script with nothing to say', async () => {
      await expect(speak('   ')).rejects.toThrow()
    })
  })
}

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
