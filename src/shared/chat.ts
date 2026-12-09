import { z } from 'zod'
import { MessageBlock } from './blocks'
import { Activity, QueueChange, TurnClock } from './blocks-stream'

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
  z.object({
    type: z.literal('status'),
    generationId: z.uuid(),
    status: ChatStatus,
    /** What the agent does right now and how many messages wait (spec 024). Absent when idle. */
    activity: Activity.optional(),
    /** The turn's start and (on the closing idle event) end time, for "Worked for 59s". */
    turn: TurnClock.optional(),
  }),
  z.object({ type: z.literal('queue'), generationId: z.uuid(), change: QueueChange }),
])
export type ChatEvent = z.infer<typeof ChatEvent>
