/** One finished chunk: how long the speech is, how long making it took, and how many words it had. */
export type Measure = { audioSeconds: number; wallSeconds: number; words: number }
export type Estimate = { rtf?: number; etaSeconds?: number; slow: boolean }

const WINDOW = 6

/**
 * Real-time factor (seconds of work per second of speech) from the latest measured chunks, and the time left
 * from the speech still to make. Nothing is guessed: with fewer than two chunks there is no estimate.
 * Slow means the computer cannot make speech as fast as it plays (factor of 1 or more).
 */
export function estimate(done: readonly Measure[], remainingWords: number): Estimate {
  if (done.length < 2) return { slow: false }
  const recent = done.slice(-WINDOW)
  const audio = recent.reduce((a, d) => a + d.audioSeconds, 0)
  const wall = recent.reduce((a, d) => a + d.wallSeconds, 0)
  const words = recent.reduce((a, d) => a + d.words, 0)
  if (audio <= 0 || words <= 0) return { slow: false }
  const rtf = wall / audio
  return { rtf, etaSeconds: remainingWords * (audio / words) * rtf, slow: rtf >= 1 }
}

export function describeDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  if (s < 60) return `${s} s`
  const min = Math.floor(s / 60)
  const rest = s % 60
  return rest === 0 ? `${min} min` : `${min} min ${rest} s`
}

/** The plain explanation shown (and told to the agent) when measured speed is slow. */
export function voiceNote(slow: boolean): string | undefined {
  return slow
    ? 'This is taking longer because this computer is slower. The work continues in the background and the video will be ready when it finishes.'
    : undefined
}

/** What a voice job reports after every finished piece: lines done, work left (for the estimate) and the last measure. */
export type SpeakProgress = {
  linesDone: number
  linesTotal: number
  /** Words not yet spoken, for the time estimate. */
  remainingWords: number
  /** The piece that just finished; absent when it came from disk. */
  measure?: Measure
}
