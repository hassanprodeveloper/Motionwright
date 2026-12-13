import { z } from 'zod'

/**
 * Spec 061 S7: a soundtrack is a JSON score, not code. A fixed, trusted renderer (`soundtrack-render.ts`) turns it
 * into a WAV, so nothing the agent writes is ever executed.
 */

export const SOUNDTRACK_RATE = 44100
export const SOUNDTRACK_FILE = 'soundtrack.wav'
export const BEATS_FILE = 'beats.json'
export const MIN_SECONDS = 5
export const MAX_SECONDS = 180

const unit = z.number().min(0).max(1)
const gain = unit.default(0.8)
const pan = z.number().min(-1).max(1).default(0)

/** A MIDI number or a name such as `C2`, `F#3`, `Bb4`. */
const Pitch = z.union([
  z.number().int().min(0).max(127),
  z.string().regex(/^[A-G][#b]?-?[0-8]$/, 'Use a note name like C2, F#3 or Bb4.'),
])

const Envelope = z
  .object({
    attack: z.number().min(0.001).max(4).default(0.01),
    decay: z.number().min(0.001).max(4).default(0.1),
    sustain: unit.default(0.7),
    release: z.number().min(0.001).max(6).default(0.15),
  })
  .default({ attack: 0.01, decay: 0.1, sustain: 0.7, release: 0.15 })

/** A filter on the whole track; the cutoff glides to `cutoffEnd` over the track's length (a sweep). */
const Filter = z.object({
  type: z.enum(['lowpass', 'highpass', 'bandpass']),
  cutoff: z.number().min(40).max(18000),
  cutoffEnd: z.number().min(40).max(18000).optional(),
  q: z.number().min(0.3).max(12).default(0.8),
})

/** A feedback echo with no reverb. `time` is in beats, so it stays on the grid. */
const Delay = z.object({
  time: z.number().min(0.125).max(2),
  feedback: z.number().min(0).max(0.8).default(0.35),
  mix: unit.default(0.3),
})

const common = {
  name: z.string().trim().max(40).optional(),
  gain,
  pan,
  delay: Delay.optional(),
  /** The bars (0 based, end exclusive) this track plays in; default the whole piece. */
  fromBar: z.number().int().min(0).default(0),
  toBar: z.number().int().min(1).optional(),
}

/** One bar split into equal steps: `x` a hit, `X` an accent, `.` a rest. Repeats every bar of the range. */
const Pattern = z
  .string()
  .regex(/^[xX.]{1,32}$/, 'Use only x, X and . (1 to 32 steps).')
  .refine((p) => /[xX]/.test(p), 'A pattern needs at least one hit.')

const Drum = z.object({ kind: z.enum(['kick', 'snare', 'hat']), pattern: Pattern, ...common })

const Note = z.object({
  /** Beats from the start of the piece. */
  at: z.number().min(0),
  dur: z.number().min(0.0625).max(64),
  pitch: Pitch,
  vel: unit.default(0.8),
})

const Tonal = z.object({
  kind: z.enum(['bass', 'lead', 'pad']),
  wave: z.enum(['sine', 'triangle', 'saw', 'square']).default('saw'),
  /** Detuned copies of each note; 2 or 3 makes a wide pad. */
  voices: z.number().int().min(1).max(3).default(1),
  envelope: Envelope,
  filter: Filter.optional(),
  notes: z.array(Note).min(1).max(2000),
  ...common,
})

/** Filtered noise that swells over `beats` beats and ends at beat `at + beats`. */
const Riser = z.object({
  kind: z.literal('riser'),
  hits: z
    .array(z.object({ at: z.number().min(0), beats: z.number().min(0.5).max(64) }))
    .min(1)
    .max(64),
  ...common,
})

export const Track = z.discriminatedUnion('kind', [Drum, Tonal, Riser])
export type Track = z.infer<typeof Track>

export const Score = z
  .object({
    bpm: z.number().min(40).max(240),
    beatsPerBar: z.number().int().min(2).max(7).default(4),
    bars: z.number().int().min(1).max(400),
    /** Seeds the noise (hats, snares, risers): the same score gives the same file. */
    seed: z
      .number()
      .int()
      .min(0)
      .max(2 ** 31)
      .default(1),
    masterGain: gain,
    tracks: z.array(Track).min(1).max(12),
  })
  .refine((s) => scoreSeconds(s) >= MIN_SECONDS && scoreSeconds(s) <= MAX_SECONDS, {
    message: `The piece must be ${MIN_SECONDS} to ${MAX_SECONDS} seconds long (bars x beatsPerBar x 60 / bpm).`,
    path: ['bars'],
  })
export type Score = z.infer<typeof Score>

export const scoreSeconds = (s: { bpm: number; beatsPerBar: number; bars: number }): number =>
  (s.bars * s.beatsPerBar * 60) / s.bpm

export const SoundtrackPayload = z.object({
  sessionId: z.uuid(),
  title: z.string().trim().min(1).max(80),
  score: Score,
})
export type SoundtrackPayload = z.infer<typeof SoundtrackPayload>
