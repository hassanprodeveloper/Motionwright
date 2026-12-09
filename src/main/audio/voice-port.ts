import type { ScriptLine, Sentence } from '@shared/audio'

export type SpeakRequest = {
  text: string
  /** A preset id such as `af_heart`. */
  voiceId: string
  speed: number
  /** Optional lines written for the ear with a delivery and pause each; `text` is used when absent (spec 021). */
  lines?: ScriptLine[]
  /** Where to write the WAV file. */
  outFile: string
}

export type SpeakResult = { file: string; seconds: number; sentences: Sentence[] }

/**
 * Capability (ADR 0003): turns a script into spoken audio with preset voices only (ADR 0007).
 * Adapters write a WAV file and report when each sentence starts and ends, measured from the audio itself.
 */
export type Voice = {
  readonly name: string
  speak: (request: SpeakRequest) => Promise<SpeakResult>
}
