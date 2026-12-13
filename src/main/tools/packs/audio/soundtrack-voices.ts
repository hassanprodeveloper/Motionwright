import { adsr, hzOf, midiOf, noise, osc } from './soundtrack-dsp'
import { SOUNDTRACK_RATE as RATE } from './soundtrack-score'
import type { Track } from './soundtrack-score'

type Drum = Extract<Track, { kind: 'kick' | 'snare' | 'hat' }>
type Tonal = Extract<Track, { kind: 'bass' | 'lead' | 'pad' }>
type Riser = Extract<Track, { kind: 'riser' }>
export type Timing = { secPerBeat: number; beatsPerBar: number; bars: number; samples: number }

/** Adds a drum hit at `start` (samples). Kick: falling sine; snare: noise and a body tone; hat: bright noise. */
function hit(out: Float32Array, kind: Drum['kind'], start: number, amp: number, rnd: () => number) {
  const len = Math.round(RATE * (kind === 'hat' ? 0.06 : kind === 'snare' ? 0.22 : 0.35))
  let phase = 0
  let prev = 0
  for (let i = 0; i < len && start + i < out.length; i += 1) {
    const t = i / RATE
    let v: number
    if (kind === 'kick') {
      phase += (45 + 110 * Math.exp(-t * 28)) / RATE
      v = Math.sin(phase * 2 * Math.PI) * Math.exp(-t * 11)
    } else if (kind === 'snare') {
      phase += 190 / RATE
      v = rnd() * Math.exp(-t * 18) * 0.8 + Math.sin(phase * 2 * Math.PI) * Math.exp(-t * 28) * 0.5
    } else {
      const n = rnd()
      v = (n - prev) * 0.5 * Math.exp(-t * 70)
      prev = n
    }
    const at = start + i
    out[at] = (out[at] ?? 0) + v * amp
  }
}

/** Bars a track plays in, as `[from, to)`. */
export const barRange = (t: Track, bars: number): [number, number] => [
  Math.min(t.fromBar, bars),
  Math.min(t.toBar ?? bars, bars),
]

export function renderDrum(t: Drum, tm: Timing, seed: number): Float32Array {
  const out = new Float32Array(tm.samples)
  const rnd = noise(seed)
  const [from, to] = barRange(t, tm.bars)
  const steps = t.pattern.length
  const barSec = tm.secPerBeat * tm.beatsPerBar
  for (let bar = from; bar < to; bar += 1)
    for (let s = 0; s < steps; s += 1) {
      const c = t.pattern[s]
      if (c === '.') continue
      const start = Math.round((bar * barSec + (s / steps) * barSec) * RATE)
      hit(out, t.kind, start, c === 'X' ? 1 : 0.65, rnd)
    }
  return out
}

export function renderTonal(t: Tonal, tm: Timing): Float32Array {
  const out = new Float32Array(tm.samples)
  const [from, to] = barRange(t, tm.bars)
  const lo = from * tm.beatsPerBar
  const hi = to * tm.beatsPerBar
  const spread = t.voices === 1 ? [0] : t.voices === 2 ? [-7, 7] : [-9, 0, 9]
  for (const n of t.notes) {
    if (n.at < lo || n.at >= hi) continue
    const hold = n.dur * tm.secPerBeat
    const total = Math.round((hold + t.envelope.release) * RATE)
    const start = Math.round(n.at * tm.secPerBeat * RATE)
    const base = hzOf(midiOf(n.pitch))
    for (const cents of spread) {
      const dt = (base * 2 ** (cents / 1200)) / RATE
      let phase = 0
      for (let i = 0; i < total && start + i < out.length; i += 1) {
        const v = osc(t.wave, phase, dt) * adsr(t.envelope, i / RATE, hold) * n.vel
        out[start + i] = (out[start + i] ?? 0) + v / spread.length
        phase += dt
        if (phase >= 1) phase -= 1
      }
    }
  }
  return out
}

export function renderRiser(t: Riser, tm: Timing, seed: number): Float32Array {
  const out = new Float32Array(tm.samples)
  const rnd = noise(seed)
  for (const h of t.hits) {
    const start = Math.round(h.at * tm.secPerBeat * RATE)
    const len = Math.round(h.beats * tm.secPerBeat * RATE)
    let lp = 0
    for (let i = 0; i < len && start + i < out.length; i += 1) {
      const k = i / len
      const a = 0.02 + 0.5 * k * k
      lp += (rnd() - lp) * a
      out[start + i] = (out[start + i] ?? 0) + lp * k * k * 2.5
    }
  }
  return out
}
