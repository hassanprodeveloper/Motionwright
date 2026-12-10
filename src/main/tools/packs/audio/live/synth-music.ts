import { writeFile } from 'node:fs/promises'
import type { Music } from '../ports'
import type { Mood } from '../schemas'
import { encodeWav } from './wav'

/** Pure-code music (spec 008, `main:src/main/audio/synth-music.ts`): no model, no download, seeded. */

const RATE = 44_100
const TARGET_RMS = 0.1 // -20 dBFS
const MAX_PEAK = 0.9

type Style = {
  bpm: number
  chords: number[][]
  arp: boolean
  kick: boolean
  bass: boolean
  attack: number
}

// MIDI notes, four chords of four beats each.
const STYLES: Record<Mood, Style> = {
  calm: {
    bpm: 66,
    chords: [
      [57, 60, 64],
      [53, 57, 60],
      [48, 52, 55],
      [55, 59, 62],
    ],
    arp: false,
    kick: false,
    bass: false,
    attack: 0.6,
  },
  upbeat: {
    bpm: 112,
    chords: [
      [60, 64, 67],
      [55, 59, 62],
      [57, 60, 64],
      [53, 57, 60],
    ],
    arp: true,
    kick: true,
    bass: false,
    attack: 0.05,
  },
  dramatic: {
    bpm: 78,
    chords: [
      [50, 53, 57],
      [46, 50, 53],
      [43, 46, 50],
      [45, 49, 52],
    ],
    arp: false,
    kick: false,
    bass: true,
    attack: 0.3,
  },
}

const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12)

/** Small seeded generator so the same request always gives the same file. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const tone = (f: number, t: number): number =>
  Math.sin(2 * Math.PI * f * t) +
  0.35 * Math.sin(4 * Math.PI * f * t) +
  0.12 * Math.sin(6 * Math.PI * f * t)

function render(seconds: number, mood: Mood, seed: number): Float32Array {
  const style = STYLES[mood]
  const rand = mulberry32(seed)
  const shift = Math.floor(rand() * 5) - 2 // transposition, in semitones
  // A seeded shuffle (a sort with a random comparator is not stable across engines).
  const pattern = [0, 1, 2, 1, 2, 1, 0, 2]
  for (let i = pattern.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1))
    ;[pattern[i], pattern[j]] = [pattern[j] ?? 0, pattern[i] ?? 0]
  }
  const beat = 60 / (style.bpm * (0.95 + rand() * 0.1)) // each seed gets its own tempo
  const chordLen = beat * 4
  const out = new Float32Array(Math.round(seconds * RATE))
  for (let i = 0; i < out.length; i += 1) {
    const t = i / RATE
    const chord = (style.chords[Math.floor(t / chordLen) % style.chords.length] ?? []).map(
      (n) => n + shift,
    )
    const lt = t % chordLen
    const swell = Math.min(1, lt / style.attack) * Math.min(1, (chordLen - lt) / 0.5)
    let v = 0
    for (const n of chord) v += 0.2 * swell * tone(hz(n), t)
    if (style.bass) {
      const bt = lt % beat
      v += 0.5 * Math.exp(-bt * 3) * Math.sin(2 * Math.PI * hz((chord[0] ?? 48) - 24) * t)
    }
    if (style.arp) {
      const step = beat / 2
      const st = lt % step
      const note = (chord[pattern[Math.floor(lt / step) % pattern.length] ?? 0] ?? 60) + 12
      v += 0.35 * Math.exp(-st * 9) * tone(hz(note), t)
    }
    if (style.kick) {
      const kt = lt % beat
      v += 0.6 * Math.exp(-kt * 14) * Math.sin(2 * Math.PI * (45 + 90 * Math.exp(-kt * 30)) * kt)
    }
    out[i] = v
  }
  return out
}

/** Normalizes to a fixed loudness, then fades in and out softly (never longer than a third of the track). */
function finish(samples: Float32Array, seconds: number): Float32Array {
  let sum = 0
  let peak = 0
  for (const s of samples) {
    sum += s * s
    peak = Math.max(peak, Math.abs(s))
  }
  const rms = Math.sqrt(sum / Math.max(1, samples.length))
  const gain = rms === 0 ? 0 : Math.min(TARGET_RMS / rms, MAX_PEAK / peak)
  const fadeIn = Math.min(1, seconds / 3) * RATE
  const fadeOut = Math.min(1.5, seconds / 3) * RATE
  for (let i = 0; i < samples.length; i += 1) {
    const rise = Math.min(1, i / fadeIn)
    const fall = Math.min(1, (samples.length - 1 - i) / fadeOut)
    samples[i] =
      (samples[i] ?? 0) * gain * Math.sin((rise * Math.PI) / 2) * Math.sin((fall * Math.PI) / 2)
  }
  return samples
}

export const createSynthMusic = (): Music => ({
  generate: async ({ seconds, mood, seed, outFile }) => {
    await writeFile(outFile, encodeWav(finish(render(seconds, mood, seed), seconds), RATE))
    return { file: outFile }
  },
})
