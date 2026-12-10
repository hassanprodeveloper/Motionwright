import type { Mention } from '@shared/elements'
import type { QueueChange, SendMode } from '@shared/blocks-stream'
import { notImplemented } from '../not-implemented'

/** A message accepted for a session but not yet given to the engine. */
export type InboxItem = {
  id: string
  /** When it was accepted (ms). */
  at: number
  mode: SendMode
  /** `user`: recorded as a user text block when delivered. `harness`: an auto-resume prompt, never shown. */
  source: 'user' | 'harness'
  text: string
  imageIds?: string[]
  mentions?: Mention[]
  /** Harness items: the chat note added when delivered. */
  note?: string
}

export type TurnInbox = {
  push: (sessionId: string, item: InboxItem) => void
  /** False when the item was already delivered. */
  cancel: (sessionId: string, itemId: string) => boolean
  /** Drops every waiting item (stop). */
  clear: (sessionId: string) => void
  /** Removes and returns everything waiting, oldest first; delivered together as one turn. */
  take: (sessionId: string) => InboxItem[]
  /** Waiting user items (what the queue shows). */
  count: (sessionId: string) => number
}

/**
 * Messages waiting for a session's next turn (spec 047 AC-26..AC-28, kept from spec 024). Every change of
 * a user item calls `onChange` with the whole visible queue after it (`queued`, `dequeued`, `cancelled`);
 * harness items never show.
 */
export const createTurnInbox: (
  onChange: (sessionId: string, change: QueueChange) => void,
  now: () => number,
) => TurnInbox = () => notImplemented('createTurnInbox')
