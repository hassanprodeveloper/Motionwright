import { z } from 'zod'
import { QueuedMessage, SendMode } from '../../blocks-stream'
import { ChatBlock, UserMessage } from '../../chat-blocks'

const id = z.uuid()

/**
 * What a tab needs to show a session's chat (spec 050). Apply only `session:event`s with
 * `seq > lastSeq` afterwards; `lastSeq` is 0 for an empty chat (the first event has seq 1).
 */
export const ChatOpened = z.object({
  blocks: z.array(ChatBlock),
  lastSeq: z.number().int().nonnegative(),
  /** Messages waiting for the agent in this session. */
  queue: z.array(QueuedMessage),
  isRunning: z.boolean(),
})
export type ChatOpened = z.infer<typeof ChatOpened>

/** A session's chat (spec 050, PRD R2). Turns themselves run in the TurnRunner (spec 047). */
export const chatContract = {
  'chat:open': { input: z.object({ id }), output: ChatOpened },
  /**
   * Text, answers to questions, a plan decision or an output decision. While a turn runs, `queue`
   * waits for the next turn and `interrupt` stops the running turn and runs this now.
   */
  'chat:send': {
    input: z.object({ id, message: UserMessage, mode: SendMode.default('queue') }),
    output: z.void(),
  },
  /** Takes a waiting message back; a no-op when it was already delivered. */
  'chat:cancelQueued': { input: z.object({ id, queuedId: z.string().min(1) }), output: z.void() },
  /** Stops the running turn. */
  'chat:cancel': { input: z.object({ id }), output: z.void() },
  /** Runs the last turn again; refused unless the chat ends with a retryable error. */
  'chat:retry': { input: z.object({ id }), output: z.void() },
  /** Cancels a "waiting to carry on" notice; `token` comes from the notice's action (spec 054 AC-16b). */
  'chat:cancelWait': { input: z.object({ id, token: z.string().min(1) }), output: z.void() },
} as const
