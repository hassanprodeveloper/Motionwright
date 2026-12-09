import { MessageBlock } from '@shared/blocks'
import type { Activity, QueuedMessage, TurnClock } from '@shared/blocks-stream'
import type { ChatEvent, ChatStatus } from '@shared/chat'

export type ChatState = {
  blocks: MessageBlock[]
  status: ChatStatus
  /** What the agent does right now (from `status` events); absent when idle. */
  activity?: Activity
  /** The running turn's clock; `endedAt` is set once it ended. */
  turn?: TurnClock
  /** Messages waiting for the agent, as the main process reports them (spec 024). */
  queue: QueuedMessage[]
}

export const emptyChat: ChatState = { blocks: [], status: 'idle', queue: [] }

/** Folds a pushed chat event into the transcript shown on screen. Events for other generations are ignored. */
export function applyChatEvent(
  state: ChatState,
  event: ChatEvent,
  generationId: string,
): ChatState {
  if (event.generationId !== generationId) return state
  if (event.type === 'status')
    return {
      ...state,
      status: event.status,
      activity: event.status === 'idle' ? undefined : (event.activity ?? state.activity),
      turn: event.turn ?? state.turn,
    }
  if (event.type === 'queue') return { ...state, queue: event.change.queue }
  if (event.type === 'block')
    return state.blocks.some((b) => b.id === event.block.id)
      ? state
      : { ...state, blocks: [...state.blocks, event.block] }
  return {
    ...state,
    blocks: state.blocks.map((b) => {
      if (b.id !== event.id) return b
      const merged = MessageBlock.safeParse({ ...b, ...event.patch })
      return merged.success ? merged.data : b
    }),
  }
}
