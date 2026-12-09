import { z } from 'zod'

/** One video in the "Re-voice all videos" list (spec 021). */
export const VideoVoiceStatus = z.object({
  id: z.uuid(),
  title: z.string(),
  /** False when the video is skipped; `reason` then says why in plain words. */
  eligible: z.boolean(),
  reason: z.string().optional(),
  /** What the current version is: a draft stays a draft, a final gets a new final too. */
  stage: z.enum(['draft', 'final']).optional(),
})
export type VideoVoiceStatus = z.infer<typeof VideoVoiceStatus>

/** The result of refreshing one video. A refresh always makes a NEW version (ADR 0010). */
export const RefreshOutcome = z.discriminatedUnion('state', [
  z.object({ state: z.literal('done'), versionId: z.string(), final: z.boolean() }),
  z.object({ state: z.literal('skipped'), reason: z.string() }),
  z.object({ state: z.literal('failed'), error: z.string() }),
])
export type RefreshOutcome = z.infer<typeof RefreshOutcome>
