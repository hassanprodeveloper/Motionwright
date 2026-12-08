import { z } from 'zod'
import { MessageBlock } from './blocks'

export const ChatStatus = z.enum(['idle', 'thinking'])
export type ChatStatus = z.infer<typeof ChatStatus>

/** Pushed from main to the renderer while a generation's chat changes. */
export const ChatEvent = z.discriminatedUnion('type', [
  z.object({ type: z.literal('block'), generationId: z.uuid(), block: MessageBlock }),
  z.object({
    type: z.literal('patch'),
    generationId: z.uuid(),
    id: z.string(),
    patch: z.record(z.string(), z.unknown()),
  }),
  z.object({ type: z.literal('status'), generationId: z.uuid(), status: ChatStatus }),
])
export type ChatEvent = z.infer<typeof ChatEvent>
