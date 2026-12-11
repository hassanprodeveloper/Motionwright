import { z } from 'zod'
import { DictationSettings, defaultDictationSettings } from './dictation/settings'
import { MemoryMode } from './memory'

/** Most agent turns at once the user may choose (spec 050); default DEFAULT_MAX_CONCURRENT_TURNS (3). */
export const MAX_CONCURRENT_TURNS_LIMIT = 8
const DEFAULT_TURNS = 3

export const Settings = z.object({
  schemaVersion: z.literal(1),
  claude: z.object({ lastKnownPath: z.string().optional() }),
  research: z.object({ enabled: z.boolean() }),
  /** Platform assistants (spec 017). Defaults keep settings files written before this key loading. */
  platforms: z
    .object({
      youtube: z.object({ enabled: z.boolean().default(true) }).default({ enabled: true }),
    })
    .default({ youtube: { enabled: true } }),
  /** The voice pack prompt (spec 038): `skipped` hides the Setup nudge; the pack stays installable. */
  voicePack: z.object({ skipped: z.boolean().default(false) }).default({ skipped: false }),
  /** Harness turns (spec 050, ADR 0020). Defaults keep settings files written before this key loading. */
  turns: z
    .object({
      maxConcurrent: z.number().int().min(1).max(MAX_CONCURRENT_TURNS_LIMIT).default(DEFAULT_TURNS),
    })
    .default({ maxConcurrent: DEFAULT_TURNS }),
  /** Continue by itself after a crash, lost internet or usage limit (spec 054 AC-17). */
  continueAfterBreak: z.boolean().default(true),
  /** User memory (spec 055 AC-11). */
  memory: MemoryMode.default('on'),
  /** Voice dictation (spec 057). Defaults keep settings files written before this key loading. */
  dictation: DictationSettings.default(defaultDictationSettings),
})

export type Settings = z.infer<typeof Settings>

export const defaultSettings: Settings = {
  schemaVersion: 1,
  claude: {},
  research: { enabled: true },
  platforms: { youtube: { enabled: true } },
  voicePack: { skipped: false },
  turns: { maxConcurrent: DEFAULT_TURNS },
  continueAfterBreak: true,
  memory: 'on',
  dictation: defaultDictationSettings,
}
