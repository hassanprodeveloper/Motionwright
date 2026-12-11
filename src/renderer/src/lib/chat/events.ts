import type { Activity, QueuedMessage, TurnClock } from '@shared/blocks-stream'
import { ChatBlock } from '@shared/chat-blocks'
import type { ChatOpened } from '@shared/ipc/harness/contract-chat'
import type { SessionEvent } from '@shared/session-events'
import type { SessionStatus } from '@shared/sessions'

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
  return {
    sessionId,
    blocks: [...opened.blocks],
    lastSeq: opened.lastSeq,
    status,
    isRunning: opened.isRunning,
    queue: [...opened.queue],
  }
}

/** Applies one in-order event (seq = lastSeq + 1) to the state. */
function apply(state: ChatViewState, event: SessionEvent): ChatViewState {
  const next = { ...state, lastSeq: event.seq }
  switch (event.type) {
    case 'block':
      if (state.blocks.some((b) => b.id === event.block.id)) return next
      return { ...next, blocks: [...state.blocks, event.block] }
    case 'patch': {
      const blocks = state.blocks.map((b) => {
        if (b.id !== event.id) return b
        const merged = { ...b, ...event.patch }
        return ChatBlock.safeParse(merged).success ? (merged as ChatBlock) : b
      })
      return { ...next, blocks }
    }
    case 'status': {
      const working = event.status === 'working'
      // `working` also covers waiting on a job with no turn running, so the turn clock decides when sent.
      const isRunning = event.turn
        ? event.turn.endedAt === undefined
        : working && (state.isRunning || event.activity !== undefined)
      const out: ChatViewState = { ...next, status: event.status, isRunning }
      if (working && event.activity) out.activity = event.activity
      else if (!working) delete out.activity
      if (event.turn) out.turn = event.turn
      return out
    }
    case 'queue':
      return { ...next, queue: [...event.change.queue] }
  }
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
  if (event.sessionId !== state.sessionId || event.seq <= state.lastSeq) {
    return { state, reload: false }
  }
  if (event.seq > state.lastSeq + 1) return { state, reload: true }
  return { state: apply(state, event), reload: false }
}

/**
 * AC-38: events that arrived while `chat:open` was in flight, applied in seq order after the opened
 * state (those ≤ lastSeq dropped). `reload` when they leave a gap.
 */
export function applyBuffered(
  state: ChatViewState,
  buffered: SessionEvent[],
): { state: ChatViewState; reload: boolean } {
  let current = state
  for (const event of [...buffered].sort((a, b) => a.seq - b.seq)) {
    const r = applySessionEvent(current, event)
    if (r.reload) return { state: current, reload: true }
    current = r.state
  }
  return { state: current, reload: false }
}
