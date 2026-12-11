// Adapted from Orca src/shared/speech/speech-types.ts (MIT, © 2026 Lovecast Inc.), as Zod schemas.
import { z } from 'zod'
import { DictationTerm } from './types'

export const DictationState = z.enum(['idle', 'starting', 'listening', 'stopping', 'error'])
export type DictationState = z.infer<typeof DictationState>

/** Stored mode; Auto is `toggle` plus `dictationHoldToRecord` (see shortcut-mode.ts). */
export const DictationMode = z.enum(['toggle', 'hold'])
export type DictationMode = z.infer<typeof DictationMode>

export const SpeechGpuMode = z.enum(['auto', 'off'])
export type SpeechGpuMode = z.infer<typeof SpeechGpuMode>

export const DICTATION_LANGUAGE_AUTO = 'auto'
export const DEFAULT_DICTATION_CORRECTION_WORD = 'scratch that'

/** Orca's VoiceSettings, minus Orca-only fields (terminal confirm, repo hint). Defaults are Orca's. */
export const DictationSettings = z.object({
  enabled: z.boolean().default(false),
  sttModel: z.string().default(''),
  /** 'auto' or an ISO-639-1 code. */
  dictationLanguage: z.string().default(DICTATION_LANGUAGE_AUTO),
  dictationMode: DictationMode.default('toggle'),
  dictationHoldToRecord: z.boolean().default(true),
  /** Drops "um", "uh" and their equivalents in the dictation language before text is inserted. */
  removeFillerWords: z.boolean().default(true),
  /** null = system default input device. */
  microphoneDeviceId: z.string().nullable().default(null),
  /** Cached label for display when the preferred device is unplugged. */
  microphoneDeviceLabel: z.string().nullable().default(null),
  /** Minutes an idle on-device model stays loaded; 0 unloads after each dictation, null never unloads. */
  unloadModelAfterMinutes: z.number().int().nonnegative().nullable().default(15),
  /** Seconds of silence that end a toggled dictation; null never does. */
  stopAfterSilenceSeconds: z.number().int().positive().nullable().default(60),
  /** 'off' keeps on-device recognition on the CPU, for machines whose GPU driver crashes. */
  speechGpu: SpeechGpuMode.default('auto'),
  /** Personal dictionary. */
  dictationTerms: z.array(DictationTerm).default([]),
  /** Sends each dictation's text through AI cleanup before it lands. */
  aiCleanup: z.boolean().default(false),
  /** The agent the user agreed to send dictated text to; cleanup stays off for any other. */
  aiCleanupConsentAgent: z.string().optional(),
  /** The Claude model cleanup runs on; Haiku keeps the wait short. */
  aiCleanupModel: z.string().default('haiku'),
  /** Replaces the built-in cleanup instructions. */
  aiCleanupInstructions: z.string().optional(),
  /** Said to take back what came just before it; only AI cleanup acts on it. */
  dictationCorrectionWord: z.string().default(DEFAULT_DICTATION_CORRECTION_WORD),
})
export type DictationSettings = z.infer<typeof DictationSettings>
export const defaultDictationSettings: DictationSettings = DictationSettings.parse({})

/**
 * A partial update: the same fields with their defaults stripped. Zod 4 still fills defaults inside
 * `.partial()`, which would reset every field the patch leaves out.
 */
export const DictationSettingsPatch = z.object(
  Object.fromEntries(
    Object.entries(DictationSettings.shape).map(([key, field]) => [
      key,
      (field instanceof z.ZodDefault ? field.unwrap() : field).optional(),
    ]),
  ),
) as unknown as z.ZodType<Partial<DictationSettings>>
