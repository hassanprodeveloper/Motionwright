import { z } from 'zod'
import {
  DictationSettings,
  DictationSettingsPatch,
  defaultDictationSettings,
} from '../../dictation/settings'
import { MemoryMode } from '../../memory'
import { DEFAULT_MAX_CONCURRENT_TURNS } from '../../sessions'
import { MAX_CONCURRENT_TURNS_LIMIT } from '../../settings'

export { MAX_CONCURRENT_TURNS_LIMIT }

/** Shown when `settings:update` gets a turn limit outside 1..8 (AC-30). */
export const TURNS_RANGE_MESSAGE = `Choose between 1 and ${MAX_CONCURRENT_TURNS_LIMIT} turns at once.`

/** The app-wide settings the harness UI edits (spec 050). Engine settings live in `engine:*` (spec 047). */
export const AppSettings = z.object({
  /** Web research tools on or off for every session (PRD R4). */
  researchEnabled: z.boolean().default(true),
  /** Most agent turns running at once across sessions (ADR 0020). */
  maxConcurrentTurns: z
    .number()
    .int()
    .min(1)
    .max(MAX_CONCURRENT_TURNS_LIMIT)
    .default(DEFAULT_MAX_CONCURRENT_TURNS),
  /** The user skipped the voice pack prompt on Setup; the pack stays installable (spec 038, review round 2). */
  voicePackSkipped: z.boolean().default(false),
  /** Voice dictation (spec 057). */
  dictation: DictationSettings.default(defaultDictationSettings),
  /** What the agent may do with user memory (spec 055 AC-11). */
  memory: MemoryMode.default('on'),
  /** Carry on by itself after a crash, lost internet or usage limit (spec 054 AC-17). */
  continueAfterBreak: z.boolean().default(true),
})
export type AppSettings = z.infer<typeof AppSettings>

export const AppSettingsPatch = z
  .object({
    researchEnabled: z.boolean(),
    maxConcurrentTurns: z
      .number()
      .int(TURNS_RANGE_MESSAGE)
      .min(1, TURNS_RANGE_MESSAGE)
      .max(MAX_CONCURRENT_TURNS_LIMIT, TURNS_RANGE_MESSAGE),
    voicePackSkipped: z.boolean(),
    /** Merged into the saved dictation settings field by field. */
    dictation: DictationSettingsPatch,
    memory: MemoryMode,
    continueAfterBreak: z.boolean(),
  })
  .partial()
  .refine((p) => Object.keys(p).length > 0, { message: 'Change at least one setting.' })
export type AppSettingsPatch = z.infer<typeof AppSettingsPatch>

export const AppInfo = z.object({ name: z.string(), version: z.string(), platform: z.string() })
export type AppInfo = z.infer<typeof AppInfo>

/**
 * App info and settings (spec 050). Replaces `app:getInfo`, `app:ping`, `settings:get`,
 * `settings:setResearch`, `settings:setPlatform` and `settings:setVoicePackSkipped` (Phase 0).
 */
export const appContract = {
  'app:getInfo': { input: z.void(), output: AppInfo },
  'settings:get': { input: z.void(), output: AppSettings },
  'settings:update': { input: AppSettingsPatch, output: AppSettings },
} as const
