import { readFile } from 'node:fs/promises'
import type { Word } from '@shared/audio'
import type { Transcriber } from './transcriber-port'
import { readWav } from './wav'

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
