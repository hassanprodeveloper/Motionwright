import { z } from 'zod'
import { ElementRef } from './elements'

/**
 * The kit's narrator (lead decision): a voice element (a voice-pack sample `pack-<id>`, an own voice
 * `own-<id>`, or a user recording). The `preset` kind is the removed Kokoro voices (spec 058): kept readable so old kits load,
 * reported as "Voice no longer available".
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
