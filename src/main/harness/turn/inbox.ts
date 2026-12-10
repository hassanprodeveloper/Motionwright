import type { Mention } from '@shared/elements'
import type { QueueChange, QueuedMessage, SendMode } from '@shared/blocks-stream'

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

const view = (i: InboxItem): QueuedMessage => ({
  id: i.id,
  text: i.text,
  at: i.at,
  mode: i.mode,
  ...(i.mentions?.length ? { mentions: i.mentions } : {}),
})

/**
 * Messages waiting for a session's next turn (spec 047 AC-26..AC-28, kept from spec 024). Every change of
 * a user item calls `onChange` with the whole visible queue after it (`queued`, `dequeued`, `cancelled`);
 * harness items never show.
 */
export const createTurnInbox = (
  onChange: (sessionId: string, change: QueueChange) => void,
  now: () => number,
): TurnInbox => {
  const items = new Map<string, InboxItem[]>()
  const list = (id: string): InboxItem[] => items.get(id) ?? []
  const shown = (id: string): QueuedMessage[] =>
    list(id)
      .filter((i) => i.source === 'user')
      .map(view)
  const change = (id: string, op: QueueChange['op'], i: InboxItem): void => {
    if (i.source === 'user') onChange(id, { op, item: view(i), at: now(), queue: shown(id) })
  }
  const remove = (id: string, item: InboxItem): void => {
    const rest = list(id).filter((i) => i !== item)
    if (rest.length > 0) items.set(id, rest)
    else items.delete(id)
  }
  return {
    push: (id, item) => {
      items.set(id, [...list(id), item])
      change(id, 'queued', item)
    },
    cancel: (id, itemId) => {
      const item = list(id).find((i) => i.id === itemId)
      if (!item) return false
      remove(id, item)
      change(id, 'cancelled', item)
      return true
    },
    clear: (id) => {
      for (const item of [...list(id)]) {
        remove(id, item)
        change(id, 'cancelled', item)
      }
    },
    take: (id) => {
      const batch = list(id)
      items.delete(id)
      // Report each as delivered, the visible queue shrinking one by one.
      const left = [...batch]
      for (const item of batch) {
        left.shift()
        if (item.source === 'user')
          onChange(id, {
            op: 'dequeued',
            item: view(item),
            at: now(),
            queue: left.filter((i) => i.source === 'user').map(view),
          })
      }
      return batch
    },
    count: (id) => shown(id).length,
  }
}
