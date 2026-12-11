/** Test helper: speech-like audio (bursts with pauses, quiet lead-in and fade-out) so take checks see a plausible clip. */

export type Synth = {
  seconds: number
  rate?: number
  /** Peak amplitude (default 0.4). */
  level?: number
  /** Silence before the first word (default 0.15 s). */
  lead?: number
  /** Silence after the last word (default 0.2 s). */
  tail?: number
  /** Set to hold the voice at constant level (a drone). */
  flat?: boolean
  /** A gap of this many seconds in the middle. */
  gap?: number
  /** Cut off hard instead of fading out. */
  abrupt?: boolean
}

export function synthSpeech(o: Synth): Float32Array {
  const rate = o.rate ?? 8000
  const total = Math.round(o.seconds * rate)
  const out = new Float32Array(total)
  const lead = Math.round((o.lead ?? 0.15) * rate)
  const tail = Math.round((o.tail ?? 0.2) * rate)
  const gapStart = o.gap ? Math.round(total / 2 - (o.gap * rate) / 2) : -1
  const gapEnd = o.gap ? gapStart + Math.round(o.gap * rate) : -1
  for (let i = lead; i < total - tail; i += 1) {
    if (i >= gapStart && i < gapEnd) continue
    const t = i / rate
    const syllable = o.flat ? 1 : 0.15 + 0.85 * Math.abs(Math.sin(Math.PI * t * 3.3))
    const word = o.flat || (o.abrupt && i > total - 0.1 * rate) ? 1 : (t * 1.1) % 1 > 0.88 ? 0 : 1 // short breaths between words
    const fade = o.abrupt ? 1 : Math.min(1, (total - tail - i) / (0.05 * rate))
    out[i] = (o.level ?? 0.4) * syllable * word * fade * Math.sin(2 * Math.PI * 180 * t)
  }
  return out
}

/** The same text speaks for about this long: 2.8 words per second. */
export const speechSeconds = (text: string): number => text.trim().split(/\s+/).length / 2.8
