import { measure } from './take-metrics'
import type { Metrics } from './take-metrics'

export type TakeAudio = { samples: Float32Array; rate: number }
export type TakeFailure =
  'empty' | 'clipped' | 'too-short' | 'too-long' | 'long-silence' | 'flat' | 'cut-off' | 'loop'
export type TakeVerdict = Metrics & { failures: TakeFailure[] }
export type TakeChoice = {
  /** Position in the takes given, from 0. */
  index: number
  /** Every take failed a check: the least bad one was used. */
  degraded: boolean
  reasons: TakeFailure[]
  /** What each take failed, in the order given. */
  failures: TakeFailure[][]
}

/** Plain-language reason for each failure, for the take report. */
export const FAILURE_TEXT: Record<TakeFailure, string> = {
  empty: 'nothing was said',
  clipped: 'the sound distorts',
  'too-short': 'spoken too fast for the words',
  'too-long': 'spoken too slowly or stretched for the words',
  'long-silence': 'a long silence in the middle',
  flat: 'a steady drone instead of speech',
  'cut-off': 'the sentence is cut off',
  loop: 'words seem to repeat',
}

const WPS_MIN = 1.2
// Spec says about 4.5; a real 5-word line from Zephyr on CPU came out at 4.7 and was fine, so the bound is looser.
const WPS_MAX = 5.5
const SLACK = 0.5 // seconds a short line may run over the slow bound
const MAX_GAP = 1 // seconds of silence inside one line
const SIBLING_SHORT = 0.6
const SIBLING_LONG = 1.4

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? (s[mid] ?? 0) : ((s[mid - 1] ?? 0) + (s[mid] ?? 0)) / 2
}

/** Objective checks on every take from its samples alone (handoff lesson: the agent cannot listen). */
export function analyseTakes(text: string, takes: TakeAudio[]): TakeVerdict[] {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  const metrics = takes.map((t) => measure(t.samples, t.rate))
  return metrics.map((m, i) => {
    const failures: TakeFailure[] = []
    if (m.speech < 0.2 || m.peak < 0.01) return { ...m, failures: ['empty'] }
    if (m.clipped >= 3) failures.push('clipped')
    if (m.speech < words / WPS_MAX) failures.push('too-short')
    if (m.speech > words / WPS_MIN + SLACK) failures.push('too-long')
    if (m.gap > MAX_GAP) failures.push('long-silence')
    if (m.variation < 0.2 && m.speech > 1) failures.push('flat')
    const others = metrics.filter((o, j) => j !== i && o.speech >= 0.2).map((o) => o.speech)
    const ref = others.length > 0 ? median(others) : 0
    if (m.abrupt || (ref > 0 && m.speech < SIBLING_SHORT * ref)) failures.push('cut-off')
    if (ref > 0 && m.speech > SIBLING_LONG * ref) failures.push('loop')
    return { ...m, failures }
  })
}

/** The clean take closest to the typical length; if none is clean, the one with fewest failures, marked degraded. */
export function chooseTake(text: string, takes: TakeAudio[]): TakeChoice {
  const verdicts = analyseTakes(text, takes)
  const mid = median(verdicts.map((v) => v.speech))
  const order = verdicts
    .map((v, index) => ({ v, index }))
    .sort(
      (a, b) =>
        a.v.failures.length - b.v.failures.length ||
        Math.abs(a.v.speech - mid) - Math.abs(b.v.speech - mid),
    )
  const best = order[0]
  const failures = verdicts.map((v) => v.failures)
  if (!best) return { index: 0, degraded: true, reasons: ['empty'], failures }
  return {
    index: best.index,
    degraded: best.v.failures.length > 0,
    reasons: best.v.failures,
    failures,
  }
}
