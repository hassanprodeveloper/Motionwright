import { z } from 'zod'

const checkedAt = z.string()

/** Result of the Claude CLI health check (ADR 0004). Never carries account details. */
export const ClaudeStatus = z.discriminatedUnion('state', [
  z.object({
    state: z.literal('ready'),
    version: z.string(),
    path: z.string(),
    /** Plan name such as "Max 5x"; never email or organisation. */
    plan: z.string().optional(),
    checkedAt,
  }),
  z.object({ state: z.literal('not-installed'), checkedAt }),
  z.object({
    state: z.literal('outdated'),
    version: z.string(),
    path: z.string(),
    minimum: z.string(),
    checkedAt,
  }),
  z.object({
    state: z.literal('broken'),
    reason: z.string(),
    lastPath: z.string(),
    checkedAt,
  }),
  z.object({
    state: z.literal('not-signed-in'),
    version: z.string(),
    path: z.string(),
    checkedAt,
  }),
])

export type ClaudeStatus = z.infer<typeof ClaudeStatus>

/** One rate-limit window the CLI reports in its stream (`rate_limit_event`). */
export const UsageWindow = z.object({
  id: z.enum(['five_hour', 'seven_day']),
  /** Fraction used, 0 to 1. */
  utilization: z.number(),
  /** When the window resets, unix seconds. */
  resetsAt: z.number(),
})
export type UsageWindow = z.infer<typeof UsageWindow>

/** Latest limits seen in this session. Only known after a chat turn has run. */
export const ClaudeUsage = z.object({ windows: z.array(UsageWindow), seenAt: z.string() })
export type ClaudeUsage = z.infer<typeof ClaudeUsage>
