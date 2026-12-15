import { SOUNDTRACK_RATE as RATE } from './soundtrack-score'

/** Small deterministic DSP helpers for the soundtrack renderer (spec 061 S7). No Math.random anywhere. */

/** Seeded noise in -1..1 (mulberry32). */
export function noise(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1
  }
}

const NAMES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** MIDI number of `60` or `C4`; middle C is C4. */
export function midiOf(pitch: number | string): number {
  if (typeof pitch === 'number') return pitch
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(pitch)
  if (!m) return 60
  const shift = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0
  return (Number(m[3]) + 1) * 12 + (NAMES[m[1] ?? 'C'] ?? 0) + shift
}
export const hzOf = (midi: number): number => 440 * 2 ** ((midi - 69) / 12)

/** PolyBLEP correction: removes most aliasing from saw and square edges. */
const blep = (t: number, dt: number): number => {
  if (t < dt) {
    const x = t / dt
    return x + x - x * x - 1
  }
  if (t > 1 - dt) {
    const x = (t - 1) / dt
    return x * x + x + x + 1
  }
  return 0
}

export type Wave = 'sine' | 'triangle' | 'saw' | 'square'

/** One oscillator sample; `phase` and `hz` give 0..1 phase and the step per sample is `hz / RATE`. */
export function osc(wave: Wave, phase: number, dt: number): number {
  if (wave === 'sine') return Math.sin(phase * 2 * Math.PI)
  if (wave === 'triangle') return 1 - 4 * Math.abs(phase - 0.5)
  if (wave === 'saw') return 2 * phase - 1 - blep(phase, dt)
  const sq = phase < 0.5 ? 1 : -1
  return sq + blep(phase, dt) - blep((phase + 0.5) % 1, dt)
}

export type Adsr = { attack: number; decay: number; sustain: number; release: number }

/** Envelope level `t` seconds after the note started, for a note held `hold` seconds. */
export function adsr(e: Adsr, t: number, hold: number): number {
  const level = (u: number): number =>
    u < e.attack
      ? u / e.attack
      : u < e.attack + e.decay
        ? 1 - (1 - e.sustain) * ((u - e.attack) / e.decay)
        : e.sustain
  if (t <= hold) return level(t)
  const r = (t - hold) / e.release
  return r >= 1 ? 0 : level(hold) * (1 - r)
}

export type FilterSpec = {
  type: 'lowpass' | 'highpass' | 'bandpass'
  cutoff: number
  cutoffEnd?: number | undefined
  q: number
}

/** Biquad (RBJ cookbook) in place; the cutoff glides linearly across the buffer and updates every 32 samples. */
export function applyFilter(buf: Float32Array, f: FilterSpec): void {
  let x1 = 0
  let x2 = 0
  let y1 = 0
  let y2 = 0
  let b0 = 1
  let b1 = 0
  let b2 = 0
  let a1 = 0
  let a2 = 0
  for (let i = 0; i < buf.length; i += 1) {
    if (i % 32 === 0) {
      const k = buf.length > 1 ? i / (buf.length - 1) : 0
      const hz = Math.min(f.cutoff + ((f.cutoffEnd ?? f.cutoff) - f.cutoff) * k, RATE * 0.45)
      const w = (2 * Math.PI * hz) / RATE
      const alpha = Math.sin(w) / (2 * f.q)
      const c = Math.cos(w)
      const a0 = 1 + alpha
      if (f.type === 'lowpass') [b0, b1, b2] = [(1 - c) / 2 / a0, (1 - c) / a0, (1 - c) / 2 / a0]
      else if (f.type === 'highpass')
        [b0, b1, b2] = [(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0]
      else [b0, b1, b2] = [alpha / a0, 0, -alpha / a0]
      a1 = (-2 * c) / a0
      a2 = (1 - alpha) / a0
    }
    const x0 = buf[i] ?? 0
    const y0 = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
    x2 = x1
    x1 = x0
    y2 = y1
    y1 = y0
    buf[i] = y0
  }
}

/** Feedback echo (no reverb): adds repeats of the signal every `samples` samples, mixed by `mix`. */
export function applyDelay(
  buf: Float32Array,
  samples: number,
  feedback: number,
  mix: number,
): void {
  const d = Math.max(1, Math.round(samples))
  const wet = new Float32Array(buf.length)
  for (let i = d; i < buf.length; i += 1)
    wet[i] = (buf[i - d] ?? 0) * feedback + (wet[i - d] ?? 0) * feedback
  for (let i = 0; i < buf.length; i += 1) buf[i] = (buf[i] ?? 0) + (wet[i] ?? 0) * mix
}
