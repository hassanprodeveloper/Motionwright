import type { Mood } from '@shared/audio'

export type MusicRequest = {
  seconds: number
  mood: Mood
  seed: number
  /** Where to write the WAV file. */
  outFile: string
}

/**
 * Capability (ADR 0003): makes a background track of an exact length. Every adapter writes a WAV file,
 * returns its path, and is deterministic for the same request (the seed is part of it).
 */
export type Music = {
  readonly name: string
  generate: (request: MusicRequest) => Promise<{ file: string }>
}
