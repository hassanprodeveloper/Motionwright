import { readFile, writeFile } from 'node:fs/promises'
import type { Sentence, Word } from '@shared/audio'
import { splitSentences } from './sentences'
import type { Transcriber } from './transcriber-port'
import type { Voice } from './voice-port'
import { encodeWav, readWav } from './wav'

const RATE = 8000
const SECONDS_PER_WORD = 0.35
const PAUSE = 0.25

/** Speaks nothing but takes realistic time: 0.35 s per word at speed 1, a quarter second between sentences. */
export function createFakeVoice(): Voice {
  return {
    name: 'fake',
    speak: async ({ text: plain, lines, speed, outFile }) => {
      const text = lines?.map((l) => l.text).join(' ') ?? plain
      const sentences: Sentence[] = []
      let clock = 0
      for (const s of splitSentences(text)) {
        const length = (s.split(/\s+/).length * SECONDS_PER_WORD) / speed
        sentences.push({ text: s, start: clock, end: clock + length })
        clock += length + PAUSE
      }
      if (sentences.length === 0) throw new Error('The script has no words to speak.')
      const seconds = clock - PAUSE
      const samples = new Float32Array(Math.round(seconds * RATE))
      for (let i = 0; i < samples.length; i += 1) samples[i] = 0.1 * Math.sin(i / 9)
      await writeFile(outFile, encodeWav(samples, RATE))
      return { file: outFile, seconds, sentences }
    },
  }
}

/** Reports the given words, stretched or squeezed to fit the file's real length. */
export function createFakeTranscriber(said = 'one two three four five six'): Transcriber {
  return {
    name: 'fake',
    transcribe: async (audioFile) => {
      const { seconds } = readWav(await readFile(audioFile))
      const parts = said.split(/\s+/)
      const slot = seconds / parts.length
      return parts.map((text, i): Word => ({ text, start: i * slot, end: i * slot + slot * 0.8 }))
    },
  }
}
