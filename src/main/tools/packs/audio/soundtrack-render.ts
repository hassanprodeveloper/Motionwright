import { applyDelay, applyFilter } from './soundtrack-dsp'
import { SOUNDTRACK_RATE as RATE, scoreSeconds } from './soundtrack-score'
import type { Score, Track } from './soundtrack-score'
import { renderDrum, renderRiser, renderTonal } from './soundtrack-voices'
import type { Timing } from './soundtrack-voices'

export type RenderOptions = {
  signal?: AbortSignal | undefined
  onProgress?: ((fraction: number, step: string) => void) | undefined
}
export type Rendered = { left: Float32Array; right: Float32Array; seconds: number }

const CEILING = 0.95
const yieldLoop = (): Promise<void> => new Promise((r) => setImmediate(r))

function renderTrack(t: Track, tm: Timing, seed: number): Float32Array {
  if ('pattern' in t) return renderDrum(t, tm, seed)
  if ('hits' in t) return renderRiser(t, tm, seed)
  return renderTonal(t, tm)
}

/**
 * Renders a score to stereo float channels, offline and deterministic: the same score gives the same samples.
 * Tracks are rendered one by one (with a yield between), filtered, echoed, panned, summed, then limited.
 */
export async function renderScore(score: Score, opts: RenderOptions = {}): Promise<Rendered> {
  const seconds = scoreSeconds(score)
  const tm: Timing = {
    secPerBeat: 60 / score.bpm,
    beatsPerBar: score.beatsPerBar,
    bars: score.bars,
    samples: Math.round(seconds * RATE),
  }
  const left = new Float32Array(tm.samples)
  const right = new Float32Array(tm.samples)
  for (const [i, t] of score.tracks.entries()) {
    opts.signal?.throwIfAborted()
    opts.onProgress?.(
      i / score.tracks.length,
      `Track ${i + 1} of ${score.tracks.length}: ${t.name ?? t.kind}`,
    )
    await yieldLoop()
    const buf = renderTrack(t, tm, score.seed * 131 + i + 1)
    if ('filter' in t && t.filter) applyFilter(buf, t.filter)
    if (t.delay) applyDelay(buf, t.delay.time * tm.secPerBeat * RATE, t.delay.feedback, t.delay.mix)
    const angle = ((t.pan + 1) * Math.PI) / 4
    const gl = Math.cos(angle) * t.gain
    const gr = Math.sin(angle) * t.gain
    for (let s = 0; s < tm.samples; s += 1) {
      left[s] = (left[s] ?? 0) + (buf[s] ?? 0) * gl
      right[s] = (right[s] ?? 0) + (buf[s] ?? 0) * gr
    }
  }
  opts.onProgress?.(1, 'Mastering')
  limit(left, score.masterGain)
  limit(right, score.masterGain)
  return { left, right, seconds }
}

/** Master limiter: soft knee (tanh) so the output never passes the ceiling and never clips hard. */
function limit(ch: Float32Array, gain: number): void {
  for (let i = 0; i < ch.length; i += 1)
    ch[i] = CEILING * Math.tanh(((ch[i] ?? 0) * gain) / CEILING)
}
