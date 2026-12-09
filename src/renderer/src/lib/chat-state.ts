import { MessageBlock } from '@shared/blocks'
import type { ChatBlock } from '@shared/blocks-stream'
import type { ChatEvent, ChatStatus } from '@shared/chat'

export type ChatState = { blocks: ChatBlock[]; status: ChatStatus }

/** Folds a pushed chat event into the transcript shown on screen. Events for other generations are ignored. */
export function applyChatEvent(
  state: ChatState,
  event: ChatEvent,
  generationId: string,
): ChatState {
  if (event.generationId !== generationId) return state
  if (event.type === 'status') return { ...state, status: event.status }
  if (event.type === 'block')
    return state.blocks.some((b) => b.id === event.block.id)
      ? state
      : { ...state, blocks: [...state.blocks, event.block] }
  if (event.type !== 'patch') return state
  return {
    ...state,
    blocks: state.blocks.map((b) => {
      if (b.id !== event.id || b.type === 'thinking' || b.type === 'tool') return b
      const merged = MessageBlock.safeParse({ ...b, ...event.patch })
      return merged.success ? merged.data : b
    }),
  }
}
