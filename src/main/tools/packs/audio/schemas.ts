import { z } from 'zod'
import { ElementRef } from '@shared/elements'

/** Audio pack schemas (spec 052). Carried over from `src/shared/audio.ts` (spec 008, 021), main-only now. */

/** How a line is delivered; the speech engine maps it to pace (spec 021). */
export const Delivery = z.enum(['neutral', 'warm', 'upbeat', 'calm', 'emphatic', 'soft'])
export type Delivery = z.infer<typeof Delivery>

/** Silence after a line: `none` runs on, `short` a breath, `beat` lets a point land, `long` a scene change. */
export const PauseCue = z.enum(['none', 'short', 'beat', 'long'])
export type PauseCue = z.infer<typeof PauseCue>

export const ScriptLine = z.object({
  text: z.string().trim().min(1).max(400),
  delivery: Delivery.optional(),
  pause: PauseCue.optional(),
})
export type ScriptLine = z.infer<typeof ScriptLine>

export const Mood = z.enum(['calm', 'upbeat', 'dramatic'])
export type Mood = z.infer<typeof Mood>

/** A preset voice id of the Kokoro module, for example `af_heart` (ADR 0007: presets only, no cloning). */
export const PresetVoiceId = z
  .string()
  .regex(/^[a-z]{2}_[a-z0-9]+$/, 'Use a preset id from audio_list_voices.')
export type PresetVoiceId = z.infer<typeof PresetVoiceId>

/** A library element of one kind, given to a tool as an `ElementRef` (lead decision, kernel v2). */
export const elementOf = (kind: 'voice' | 'music') =>
  ElementRef.refine((r) => r.kind === kind, { message: `Expected a ${kind} element.` })

export const Word = z.object({ text: z.string(), start: z.number().min(0), end: z.number().min(0) })
export type Word = z.infer<typeof Word>

export const Sentence = z.object({
  text: z.string(),
  start: z.number().min(0),
  end: z.number().min(0),
})
export type Sentence = z.infer<typeof Sentence>

/** `timings.json` next to the WAV in a voiceover output version; captions are built from it. */
export const VoiceoverTimings = z.object({
  seconds: z.number().positive(),
  sentences: z.array(Sentence),
  words: z.array(Word),
  /** `word`: measured per word; `sentence`: estimated from sentence times (no Whisper); `none`: length only. */
  precision: z.enum(['word', 'sentence', 'none']),
  /** Only when a narration recording was transcribed. */
  transcript: z.string().optional(),
})
export type VoiceoverTimings = z.infer<typeof VoiceoverTimings>
export const TIMINGS_FILE = 'timings.json'
export const VOICEOVER_FILE = 'voiceover.wav'
export const MUSIC_FILE = 'music.wav'
/** `recording<ext>`: a recording keeps its source extension (`.m4a`, `.mp3`, `.wav`), never re-encoded. */
export const RECORDING_BASENAME = 'recording'
/** Captions live inside the audio (or video) output version, not as an output of their own. */
export const CAPTIONS_FILE = 'captions.json'

/** One caption: at most two lines, shown from `start` to `end` seconds. */
export const Cue = z.object({
  start: z.number().min(0),
  end: z.number().min(0),
  lines: z.array(z.string()).min(1).max(2),
})
export type Cue = z.infer<typeof Cue>

const title = z.string().trim().min(1).max(80)

/** Job payload of `audio.voiceover`; a queued job is re-created from it after a restart. */
export const VoiceoverPayload = z.object({
  sessionId: z.uuid(),
  title,
  lines: z.array(ScriptLine).max(600).optional(),
  script: z.string().trim().min(1).max(30000).optional(),
  voice: PresetVoiceId,
  speed: z.number().min(0.5).max(2),
})
export type VoiceoverPayload = z.infer<typeof VoiceoverPayload>

/** Job payload of `audio.music`. The seed makes generated music repeatable for a session. */
export const MusicPayload = z.object({
  sessionId: z.uuid(),
  title,
  seconds: z.number().min(3).max(600),
  source: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('generated'), mood: Mood, seed: z.number().int().nonnegative() }),
    z.object({ kind: z.literal('library'), track: elementOf('music') }),
  ]),
})
export type MusicPayload = z.infer<typeof MusicPayload>

/** Job payload of `audio.recording`: a narration recording the user made, played as it is (ADR 0013). */
export const RecordingPayload = z.object({
  sessionId: z.uuid(),
  title,
  recording: elementOf('voice'),
  /** What the recording says, if known; used for sentence timing when Whisper is not installed. */
  script: z.string().trim().min(1).max(6000).optional(),
})
export type RecordingPayload = z.infer<typeof RecordingPayload>
