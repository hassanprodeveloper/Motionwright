import { z } from 'zod'

const checkedAt = z.string()

/** Result of the Claude CLI health check (ADR 0004). Never carries account details. */
export const ClaudeStatus = z.discriminatedUnion('state', [
  z.object({ state: z.literal('ready'), version: z.string(), path: z.string(), checkedAt }),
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
