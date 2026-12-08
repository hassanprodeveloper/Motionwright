import { z } from 'zod'

/** Draft is fast and rough for the user to approve; final is the full-quality output (spec 004). */
export const RenderStage = z.enum(['draft', 'final'])
export type RenderStage = z.infer<typeof RenderStage>

/** Capability event (ADR 0003): a render ends with exactly one `done` or `error`. */
export const RenderEvent = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('progress'),
    fraction: z.number().min(0).max(1),
    stage: z.string().optional(),
  }),
  z.object({ type: z.literal('done'), outFile: z.string() }),
  z.object({ type: z.literal('error'), error: z.string() }),
])
export type RenderEvent = z.infer<typeof RenderEvent>
