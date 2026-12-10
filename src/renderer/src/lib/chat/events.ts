import type { Activity, QueuedMessage, TurnClock } from '@shared/blocks-stream'
import type { ChatBlock } from '@shared/chat-blocks'
import type { ChatOpened } from '@shared/ipc/harness/contract-chat'
import type { SessionEvent } from '@shared/session-events'
import type { SessionStatus } from '@shared/sessions'
import { notImplemented } from '../sessions/not-implemented'

/** One open chat as the screen holds it (spec 050). */
export type ChatViewState = {
  sessionId: string
  blocks: ChatBlock[]
  /** Highest seq applied; events with seq ≤ lastSeq are duplicates. */
  lastSeq: number
  status: SessionStatus
  isRunning: boolean
  activity?: Activity
  turn?: TurnClock
  queue: QueuedMessage[]
}

/** AC-38: the state right after `chat:open`. */
export function fromOpened(
  sessionId: string,
  status: SessionStatus,
  opened: ChatOpened,
): ChatViewState {
  return notImplemented(`fromOpened(${sessionId}, ${status}, ${opened.lastSeq})`)
}

/**
 * AC-37: other sessions and seq ≤ lastSeq → unchanged; seq > lastSeq + 1 → `reload: true` (state
 * unchanged, the caller calls `chat:open` again). Otherwise applies: `block` (a known id is not added
 * twice), `patch` (merged only when the result is a valid ChatBlock), `status` (activity cleared when
 * not working), `queue`; lastSeq becomes the event's seq.
 */
export function applySessionEvent(
  state: ChatViewState,
  event: SessionEvent,
): { state: ChatViewState; reload: boolean } {
  return notImplemented(`applySessionEvent(${state.lastSeq}, ${event.seq})`)
}

/**
 * AC-38: events that arrived while `chat:open` was in flight, applied in seq order after the opened
 * state (those ≤ lastSeq dropped). `reload` when they leave a gap.
 */
export function applyBuffered(
  state: ChatViewState,
  buffered: SessionEvent[],
): { state: ChatViewState; reload: boolean } {
  return notImplemented(`applyBuffered(${state.lastSeq}, ${buffered.length})`)
}
