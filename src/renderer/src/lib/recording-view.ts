/** Words and rules for "Record your voice" (spec 038). Pure, so it is tested without a microphone. */
export const MIN_SECONDS = 5
export const MAX_SECONDS = 30
export const RECORD_RIGHTS_LABEL = 'This is my own voice, or I have the right to use it'
export const RECORD_HINT =
  'Read the text below in your normal voice, in a quiet room. 10 to 20 seconds is best.'
export const QUIET_MESSAGE = 'Move closer or speak up.'

/** A few natural, varied sentences to read aloud (about 18 seconds at an easy pace). */
export const PASSAGE: readonly string[] = [
  'Last weekend we walked down to the harbour just as the fog was lifting.',
  'The bakery on the corner had already sold out of everything but the rye bread.',
  'If you ask me, the best part of a trip is the slow morning before anyone else wakes up.',
]

export type Phase = 'idle' | 'requesting' | 'recording' | 'recorded' | 'error'

/** Minutes and seconds, for example 0:07. */
export function formatTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

/** What the live timer shows and allows at this point of the recording. */
export function timerView(seconds: number): {
  label: string
  hint: string
  canStop: boolean
  atLimit: boolean
} {
  const hint =
    seconds >= MAX_SECONDS
      ? 'Reached the 30 second limit.'
      : seconds < MIN_SECONDS
        ? 'Keep going, at least 5 seconds.'
        : seconds < 10
          ? 'Good so far. 10 to 20 seconds is best.'
          : seconds <= 20
            ? 'Great length. Stop whenever you are ready.'
            : 'You can stop now.'
  return {
    label: formatTime(seconds),
    hint,
    canStop: seconds >= MIN_SECONDS,
    atLimit: seconds >= MAX_SECONDS,
  }
}

/** Highest sample and overall energy of a recording. */
export function loudness(chunks: readonly Float32Array[]): { peak: number; rms: number } {
  let peak = 0
  let sum = 0
  let n = 0
  for (const chunk of chunks)
    for (const sample of chunk) {
      peak = Math.max(peak, Math.abs(sample))
      sum += sample * sample
      n++
    }
  return { peak, rms: n === 0 ? 0 : Math.sqrt(sum / n) }
}

/** A message when the recording is too quiet to make a good voice; undefined when fine. */
export const quietProblem = (m: { peak: number; rms: number }): string | undefined =>
  m.peak < 0.1 || m.rms < 0.008 ? QUIET_MESSAGE : undefined

/** Meter fill from a peak value: speech is quiet, so the bar is lifted a little. */
export const levelOf = (peak: number): number => Math.min(1, Math.max(0, peak) ** 0.6)

/** Plain words for why the microphone could not be used, from the browser error name. */
export function micProblem(errorName: string | undefined): string {
  if (errorName === 'NotAllowedError' || errorName === 'SecurityError')
    return 'Microphone access is blocked. Allow Motionwright to use the microphone in your system settings, then try again.'
  if (errorName === 'NotFoundError' || errorName === 'OverconstrainedError')
    return 'No microphone found. Connect one and try again.'
  if (errorName === 'NotReadableError' || errorName === 'AbortError')
    return 'The microphone is in use by another app. Close it and try again.'
  return 'Could not start the microphone. Try again.'
}

/** Which buttons work in each phase. "Use this recording" is decided by `readyProblem`. */
export function controlsFor(phase: Phase): {
  record: boolean
  stop: boolean
  play: boolean
  discard: boolean
} {
  return {
    record: phase === 'idle' || phase === 'recorded' || phase === 'error',
    stop: phase === 'recording',
    play: phase === 'recorded',
    discard: phase === 'recorded',
  }
}

/** What is still missing before the recording can be used; undefined when it is ready. */
export function readyProblem(input: {
  seconds: number
  quiet: string | undefined
  rights: boolean
}): string | undefined {
  if (input.seconds < MIN_SECONDS) return 'Record at least 5 seconds.'
  if (input.quiet) return input.quiet
  if (!input.rights) return 'Confirm this is your own voice or you have the right to use it.'
  return undefined
}
