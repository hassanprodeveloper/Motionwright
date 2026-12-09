import { z } from 'zod'

/** One spoken word with its time in seconds. */
export const Word = z.object({ text: z.string(), start: z.number().min(0), end: z.number().min(0) })
export type Word = z.infer<typeof Word>

/** One caption: at most two lines, shown from `start` to `end` seconds. */
export const Cue = z.object({
  start: z.number().min(0),
  end: z.number().min(0),
  lines: z.array(z.string()).min(1).max(2),
})
export type Cue = z.infer<typeof Cue>

export const Mood = z.enum(['calm', 'upbeat', 'dramatic'])
export type Mood = z.infer<typeof Mood>

/** A spoken sentence and when it is spoken; the agent paces its scenes from these. */
export const Sentence = z.object({ text: z.string(), start: z.number(), end: z.number() })
export type Sentence = z.infer<typeof Sentence>

export const VoiceoverResult = z.object({
  seconds: z.number().positive(),
  sentences: z.array(Sentence),
  /** Only when a narration recording was transcribed. */
  transcript: z.string().optional(),
})
export type VoiceoverResult = z.infer<typeof VoiceoverResult>

/** How a line is delivered. The speech engine maps it to pace; a richer engine may map it to emotion (spec 021). */
export const Delivery = z.enum(['neutral', 'warm', 'upbeat', 'calm', 'emphatic', 'soft'])
export type Delivery = z.infer<typeof Delivery>

/** The silence after a line: `none` runs on, `short` is a breath, `beat` lets a point land, `long` is a scene change. */
export const PauseCue = z.enum(['none', 'short', 'beat', 'long'])
export type PauseCue = z.infer<typeof PauseCue>

/** One line of narration written for the ear, with how to say it. */
export const ScriptLine = z.object({
  text: z.string().trim().min(1),
  delivery: Delivery.optional(),
  pause: PauseCue.optional(),
})
export type ScriptLine = z.infer<typeof ScriptLine>
