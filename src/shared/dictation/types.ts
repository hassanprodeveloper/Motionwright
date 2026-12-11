// Adapted from Orca src/shared/speech/speech-types.ts (MIT, © 2026 Lovecast Inc.), as Zod schemas.
import { z } from 'zod'

export const SpeechModelType = z.enum([
  'transducer',
  'paraformer',
  'whisper',
  'senseVoice',
  'nemo-ctc',
  'openai',
])
export type SpeechModelType = z.infer<typeof SpeechModelType>

export const SpeechModelProvider = z.enum(['local', 'openai', 'openai-compatible'])
export type SpeechModelProvider = z.infer<typeof SpeechModelProvider>

export const SpeechModelDownloadFile = z.object({
  name: z.string().min(1),
  url: z.url(),
  sizeBytes: z.number().int().positive(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
})
export type SpeechModelDownloadFile = z.infer<typeof SpeechModelDownloadFile>

/** One measured error rate: word error rate, or character error rate for Chinese, Japanese and Korean. */
export const SpeechModelErrorRate = z.object({
  language: z.string(),
  percent: z.number(),
  metric: z.enum(['wer', 'cer']),
  test: z.enum(['librispeech', 'fleurs']),
  clips: z.number().int(),
  /** YYYY-MM-DD of the benchmark run. */
  measuredOn: z.string(),
})
export type SpeechModelErrorRate = z.infer<typeof SpeechModelErrorRate>

export const SpeechModelManifest = z.object({
  id: z.string(),
  label: z.string(),
  /** One line under the label in the model table. */
  description: z.string().default(''),
  type: SpeechModelType,
  provider: SpeechModelProvider,
  /** The text pipeline's hint: one language, a bilingual pair such as 'zh-en', or 'multilingual'. */
  language: z.string(),
  /** Every language the model transcribes (ISO-639-1, plus 'yue' for Cantonese). */
  languages: z.array(z.string()),
  errorRates: z.array(SpeechModelErrorRate).optional(),
  /** Licence of the downloaded weights; absent for cloud models. */
  licence: z.string().optional(),
  sizeBytes: z.number().int().optional(),
  downloadFiles: z.array(SpeechModelDownloadFile).optional(),
  sampleRate: z.number().int(),
  streaming: z.boolean(),
  recommended: z.boolean().optional(),
  /** Languages one-click setup offers this model for, ahead of the recommended default. */
  suggestedFor: z.array(z.string()).optional(),
  /** Retired: never offered, and a saved selection moves to this model on load. */
  replacedBy: z.string().optional(),
  /** Codes the engine accepts; absent when it ignores the setting. */
  dictationLanguages: z.array(z.string()).optional(),
})
export type SpeechModelManifest = z.infer<typeof SpeechModelManifest>

/** A word or phrase dictation spells `term`'s way, optionally also replacing what the model hears instead. */
export const DictationTerm = z.object({
  term: z.string(),
  heardAs: z.string().optional(),
  hint: z.literal(true).optional(),
})
export type DictationTerm = z.infer<typeof DictationTerm>

/** What the engine and main push to the renderer for one dictation session. */
export const DictationEvent = z.discriminatedUnion('type', [
  z.object({ type: z.literal('ready'), sessionId: z.string() }),
  z.object({ type: z.literal('partial'), sessionId: z.string(), text: z.string() }),
  z.object({ type: z.literal('final'), sessionId: z.string(), text: z.string() }),
  /** Speech heard whose text hasn't arrived yet; only pause-cut on-device models send it. */
  z.object({ type: z.literal('pending'), sessionId: z.string(), pending: z.boolean() }),
  z.object({ type: z.literal('stopped'), sessionId: z.string() }),
  z.object({ type: z.literal('error'), sessionId: z.string(), error: z.string() }),
])
export type DictationEvent = z.infer<typeof DictationEvent>

/** Audio posted from the preload straight to the speech process; 'end' follows the last frame. */
export type SpeechAudioPortMessage =
  { type: 'feed'; samples: Float32Array; sampleRate: number } | { type: 'end' }
