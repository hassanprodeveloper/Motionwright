import { MessageBlock } from '@shared/blocks'
import type { ChatBlock } from '@shared/blocks-stream'
import type { ChatEvent, ChatStatus } from '@shared/chat'

/** One stretch of Claude working: when the turn started and, once it ended, when. */
export type Run = { start: number; end?: number }

export type ChatState = {
  blocks: ChatBlock[]
  status: ChatStatus
  /** Turns seen live this session, oldest first. History opened from disk has none (no time is stored). */
  runs?: Run[]
  /** When each block first showed up live (event time when given, else arrival time). */
  seenAt?: Record<string, number>
}

/** Event time if the sender stamped one, else `fallback`. */
export const eventTime = (event: unknown, fallback: number): number => {
  const at = (event as { at?: unknown } | null)?.at
  return typeof at === 'number' ? at : fallback
}

/** Starts a run when status becomes thinking, closes the open one when it goes back to idle. */
export function stampRuns(runs: Run[] = [], status: ChatStatus, at: number): Run[] {
  const last = runs[runs.length - 1]
  const isOpen = last !== undefined && last.end === undefined
  if (status === 'thinking') return isOpen ? runs : [...runs, { start: at }]
  return isOpen ? [...runs.slice(0, -1), { ...last, end: at }] : runs
}

/** Remembers when a block first appeared. */
export const stampSeen = (state: ChatState, id: string, at: number): ChatState =>
  state.seenAt?.[id] !== undefined ? state : { ...state, seenAt: { ...state.seenAt, [id]: at } }

/** Folds a pushed chat event into the transcript shown on screen. Events for other generations are ignored. */
export function applyChatEvent(
  state: ChatState,
  event: ChatEvent,
  generationId: string,
  now: number = Date.now(),
): ChatState {
  if (event.generationId !== generationId) return state
  const at = eventTime(event, now)
  if (event.type === 'status')
    return { ...state, status: event.status, runs: stampRuns(state.runs, event.status, at) }
  if (event.type === 'block')
    return state.blocks.some((b) => b.id === event.block.id)
      ? state
      : stampSeen({ ...state, blocks: [...state.blocks, event.block] }, event.block.id, at)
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
