import { rmsDb } from './wav-read'

/** One spoken unit as the engine made it, plus the pause the delivery planner wants after it. */
export type StitchUnit = { samples: Float32Array; rate: number; pauseAfter: number; line: number }
export type Stitched = {
  samples: Float32Array
  rate: number
  seconds: number
  /** Where each unit's speech starts and ends in the stitched audio. */
  spans: { start: number; end: number }[]
}

const SILENCE = 0.0056 // about -45 dBFS
const KEEP_LEAD = 0.03 // seconds of the engine's own lead kept, so an onset is never cut
const KEEP_TAIL = 0.08 // and of its tail, so a word ending still decays naturally
const FADE = 0.01
const MAX_GAIN_DB = 3

/** Cuts leading and trailing near-silence, keeping a short natural margin. */
function trim(s: Float32Array, rate: number): Float32Array {
  let first = 0
  while (first < s.length && Math.abs(s[first] ?? 0) < SILENCE) first += 1
  let last = s.length - 1
  while (last > first && Math.abs(s[last] ?? 0) < SILENCE) last -= 1
  if (first >= s.length) return s.slice(0, 0)
  return s.slice(
    Math.max(0, first - Math.round(KEEP_LEAD * rate)),
    Math.min(s.length, last + 1 + Math.round(KEEP_TAIL * rate)),
  )
}

const median = (xs: number[]): number => {
  const sorted = [...xs].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)] ?? 0
}

/**
 * Joins independently spoken units into one continuous narration (spec 047): edge silence trimmed, levels
 * moved toward the median (at most 3 dB, so per-line delivery still varies), 10 ms raised-cosine fades so a join
 * cannot click, and exactly the planner's pause between units. Pure; times come from the stitched timeline.
 */
export function stitch(units: readonly StitchUnit[]): Stitched {
  const first = units[0]
  if (!first) throw new Error('The script has no words to speak.')
  const rate = first.rate
  const trimmed = units.map((u) => trim(u.samples, rate))
  const levels = trimmed.map(rmsDb)
  const target = median(levels.filter(Number.isFinite))
  const parts: Float32Array[] = []
  const spans: Stitched['spans'] = []
  let clock = 0
  let total = 0
  units.forEach((u, i) => {
    const part = trimmed[i] ?? new Float32Array(0)
    const level = levels[i] ?? target
    const db = Number.isFinite(level)
      ? Math.max(-MAX_GAIN_DB, Math.min(MAX_GAIN_DB, target - level))
      : 0
    const gain = 10 ** (db / 20)
    const fade = Math.min(Math.round(FADE * rate), Math.floor(part.length / 2))
    const out = new Float32Array(part.length)
    for (let n = 0; n < part.length; n += 1) {
      const edge = Math.min(n, part.length - 1 - n)
      const w = edge < fade ? 0.5 - 0.5 * Math.cos((Math.PI * edge) / fade) : 1
      out[n] = Math.max(-1, Math.min(1, (part[n] ?? 0) * gain * w))
    }
    const length = out.length / rate
    spans.push({ start: round(clock), end: round(clock + length) })
    parts.push(out)
    total += out.length
    const isLast = i === units.length - 1
    const gap = isLast ? 0 : Math.round(u.pauseAfter * rate)
    parts.push(new Float32Array(gap))
    total += gap
    clock += length + (isLast ? 0 : u.pauseAfter)
  })
  const samples = new Float32Array(total)
  let at = 0
  for (const p of parts) {
    samples.set(p, at)
    at += p.length
  }
  return { samples, rate, seconds: round(total / rate), spans }
}

const round = (n: number): number => Math.round(n * 1000) / 1000
