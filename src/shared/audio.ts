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
