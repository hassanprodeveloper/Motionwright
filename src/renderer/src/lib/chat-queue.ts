import type { ChatBlock } from '@shared/blocks-stream'
import type { ChatStatus } from '@shared/chat'

/** A message the user wrote while Claude was working; it waits here until it can be delivered. */
export type Queued = { id: string; text: string }

export type QueueState = {
  items: Queued[]
  /** The message that asked to interrupt: it goes first and ignores a paused queue. */
  interruptId?: string
}

export const emptyQueue: QueueState = { items: [] }

export type SendMode = 'queue' | 'interrupt'

/** How a message typed now is delivered: straight away when idle, otherwise it waits its turn. */
export const modeFor = (status: ChatStatus): SendMode | 'now' =>
  status === 'idle' ? 'now' : 'queue'

export const enqueue = (q: QueueState, item: Queued): QueueState => ({
  ...q,
  items: [...q.items, item],
})

export const removeQueued = (q: QueueState, id: string): QueueState => ({
  items: q.items.filter((i) => i.id !== id),
  interruptId: q.interruptId === id ? undefined : q.interruptId,
})

/** Moves a message to the front and marks it to interrupt the running turn. */
export function sendNow(q: QueueState, id: string): QueueState {
  const item = q.items.find((i) => i.id === id)
  if (!item) return q
  return { items: [item, ...q.items.filter((i) => i.id !== id)], interruptId: id }
}

/** The queue pauses after a failed turn, so a broken request is not followed by more. */
export const isPaused = (blocks: readonly ChatBlock[]): boolean =>
  blocks[blocks.length - 1]?.type === 'error'

type Ready = { status: ChatStatus; isOpened: boolean; blocks: readonly ChatBlock[] }

/** The message to deliver now, if any: Claude is idle and the queue is not paused (or it is the interrupting one). */
export function nextToSend(q: QueueState, ready: Ready): Queued | undefined {
  const head = q.items[0]
  if (!head || ready.status !== 'idle' || !ready.isOpened) return undefined
  if (isPaused(ready.blocks) && q.interruptId !== head.id) return undefined
  return head
}
