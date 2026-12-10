import { z } from 'zod'
import { ElementRef } from './elements'

/**
 * The kit's narrator (lead decision): a preset voice (Kokoro voice id, optional speed) or a voice element
 * from the library (a user recording or pack sample).
 */
export const BrandVoice = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('preset'),
    id: z.string().trim().min(1).max(80),
    speed: z.number().min(0.5).max(2).optional(),
  }),
  z.strictObject({
    kind: z.literal('element'),
    ref: ElementRef.refine((r) => r.kind === 'voice', 'The element must be a voice.'),
  }),
])
export type BrandVoice = z.infer<typeof BrandVoice>
