import { z } from 'zod'
import { ChatBlock } from './chat-blocks'
import { Activity, QueueChange, TurnClock } from './blocks-stream'
import { SessionStatus, SessionSummary } from './sessions'

/**
 * Pushed on `session:event`. `seq` rises by one per session and is never reused, so a tab that
 * reopens can ask `chat:open` for the blocks and then apply only events with a higher `seq`.
 */
export const SessionEvent = z.intersection(
  z.object({ sessionId: z.uuid(), seq: z.number().int().nonnegative() }),
  z.discriminatedUnion('type', [
    z.object({ type: z.literal('block'), block: ChatBlock }),
    z.object({
      type: z.literal('patch'),
      id: z.string(),
      patch: z.record(z.string(), z.unknown()),
      /** Screen only (streaming text); not written to `chat.ndjson`. */
      transient: z.boolean().optional(),
    }),
    z.object({
      type: z.literal('status'),
      status: SessionStatus,
      activity: Activity.optional(),
      turn: TurnClock.optional(),
    }),
    z.object({ type: z.literal('queue'), change: QueueChange }),
  ]),
)
export type SessionEvent = z.infer<typeof SessionEvent>

/** Pushed on `sessions:changed` so the sidebar and tabs stay current without polling. */
export const SessionsChanged = z.object({ sessions: z.array(SessionSummary) })
export type SessionsChanged = z.infer<typeof SessionsChanged>

/** A session event before the bus stamps `seq` on it. */
export type SessionEventInput = SessionEvent extends infer E
  ? E extends unknown
    ? Omit<E, 'seq'>
    : never
  : never
