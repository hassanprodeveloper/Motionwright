import { StreamBlock, StreamEvent } from '@shared/blocks-stream'
import type { ChatBlock } from '@shared/blocks-stream'
import type { ChatState } from './chat-state'

const mergeStream = (b: ChatBlock, patch: Record<string, unknown>): ChatBlock => {
  const merged = StreamBlock.safeParse({ ...b, ...patch })
  return merged.success ? merged.data : b
}

/** Joins runs of deltas for the same block into one, so a burst costs one state update. */
export function coalesceDeltas(events: readonly unknown[]): unknown[] {
  const out: unknown[] = []
  for (const e of events) {
    const prev = out[out.length - 1]
    const a = StreamEvent.safeParse(prev)
    const b = StreamEvent.safeParse(e)
    if (
      a.success &&
      b.success &&
      a.data.type === 'delta' &&
      b.data.type === 'delta' &&
      a.data.id === b.data.id &&
      a.data.generationId === b.data.generationId
    )
      out[out.length - 1] = { ...a.data, text: a.data.text + b.data.text }
    else out.push(e)
  }
  return out
}

/**
 * Folds a streaming event into the transcript. Anything it does not recognise (an event type from a
 * newer main process, another generation) leaves the state as it was.
 */
export function applyStreamEvent(state: ChatState, raw: unknown, generationId: string): ChatState {
  const parsed = StreamEvent.safeParse(raw)
  if (!parsed.success || parsed.data.generationId !== generationId) return state
  const event = parsed.data
  if (event.type === 'stream-block')
    return state.blocks.some((b) => b.id === event.block.id)
      ? state
      : { ...state, blocks: [...state.blocks, event.block] }
  if (event.type === 'stream-patch')
    return {
      ...state,
      blocks: state.blocks.map((b) => (b.id === event.id ? mergeStream(b, event.patch) : b)),
    }
  const exists = state.blocks.some((b) => b.id === event.id)
  if (!exists)
    return {
      ...state,
      blocks: [...state.blocks, { type: 'text', id: event.id, role: 'agent', text: event.text }],
    }
  return {
    ...state,
    blocks: state.blocks.map((b) =>
      b.id === event.id && (b.type === 'text' || b.type === 'thinking')
        ? { ...b, text: b.text + event.text }
        : b,
    ),
  }
}
