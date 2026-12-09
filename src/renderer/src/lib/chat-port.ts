import type { UserMessage } from '@shared/blocks'
import type { ChatStatus } from '@shared/chat'
import { enqueue, modeFor } from './chat-queue'
import type { QueueState, SendMode } from './chat-queue'
import { invoke } from './ipc'

/**
 * How the renderer hands a message to the main process. When the harness learns to queue or interrupt
 * (`mode`), a port with `canQueue: true` takes over; until then `chat:send` rejects while a turn runs,
 * so the renderer keeps the queue itself (`chat-queue.ts`) and sends when the turn ends.
 */
export type ChatPort = {
  canQueue: boolean
  send: (message: UserMessage, mode: SendMode | 'now') => Promise<void>
}

/** The port that exists today: plain `chat:send`, no queue on the main side. */
export const invokePort = (id: string): ChatPort => ({
  canQueue: false,
  send: (message) => invoke('chat:send', { id, message }),
})

/**
 * Handles a message typed by the user. Returns the queue afterwards: unchanged when the message was
 * delivered (or sent to a main-side queue), longer when it now waits here.
 */
export async function submitText(
  port: ChatPort,
  status: ChatStatus,
  queue: QueueState,
  text: string,
  newId: () => string,
): Promise<QueueState> {
  const message: UserMessage = { kind: 'text', text: text.trim() }
  const mode = modeFor(status)
  if (mode === 'now' || port.canQueue) {
    try {
      await port.send(message, mode)
      return queue
    } catch (e) {
      if (mode === 'now') throw e
    }
  }
  return enqueue(queue, { id: newId(), text: message.text })
}
