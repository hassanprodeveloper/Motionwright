import type { Word } from '@shared/audio'

/**
 * Capability (ADR 0003): finds the words in a narration file and when each is spoken, in seconds.
 * Words come back in order, each with `start` before `end`.
 */
export type Transcriber = {
  readonly name: string
  transcribe: (audioFile: string) => Promise<Word[]>
}
