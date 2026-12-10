import { z } from 'zod'
import { DEFAULT_MAX_CONCURRENT_TURNS } from '../../sessions'
import { MAX_CONCURRENT_TURNS_LIMIT } from '../../settings'

export { MAX_CONCURRENT_TURNS_LIMIT }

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
})
export type AppSettings = z.infer<typeof AppSettings>

export const AppSettingsPatch = z
  .object({
    researchEnabled: z.boolean(),
    maxConcurrentTurns: z.number().int().min(1).max(MAX_CONCURRENT_TURNS_LIMIT),
  })
  .partial()
  .refine((p) => Object.keys(p).length > 0, { message: 'Change at least one setting.' })
export type AppSettingsPatch = z.infer<typeof AppSettingsPatch>

export const AppInfo = z.object({ name: z.string(), version: z.string(), platform: z.string() })
export type AppInfo = z.infer<typeof AppInfo>

/**
 * App info and settings (spec 050). Replaces `app:getInfo`, `app:ping`, `settings:get`,
 * `settings:setResearch` and `settings:setPlatform` of `contract-core.ts`/`contract.ts` at cutover.
 */
export const appContract = {
  'app:getInfo': { input: z.void(), output: AppInfo },
  'settings:get': { input: z.void(), output: AppSettings },
  'settings:update': { input: AppSettingsPatch, output: AppSettings },
} as const
