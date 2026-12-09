import { z } from 'zod'
import type { MessageBlock } from './blocks'

/**
 * Streaming additions to the chat (spec 023). Kept apart from `blocks.ts` so they merge cleanly with the
 * harness work that emits them; once the harness has its own shapes these become aliases or are deleted.
 */
const id = z.string().min(1)
/** Epoch milliseconds. Optional everywhere: the harness may stamp them, otherwise the renderer does for live events. */
const time = z.number().optional()

/** The model's reasoning, streamed in. Collapsed to one line once `isDone`. */
export const ThinkingBlock = z.object({
  type: z.literal('thinking'),
  id,
  text: z.string(),
  isDone: z.boolean().optional(),
  startedAt: time,
  endedAt: time,
})

/** One tool call: running, then done or failed. `input` and `result` are shown on expand. */
export const ToolBlock = z.object({
  type: z.literal('tool'),
  id,
  name: z.string(),
  input: z.unknown().optional(),
  result: z.string().optional(),
  state: z.enum(['running', 'done', 'failed']),
  startedAt: time,
  endedAt: time,
})

export const StreamBlock = z.discriminatedUnion('type', [ThinkingBlock, ToolBlock])
export type StreamBlock = z.infer<typeof StreamBlock>

/** Everything the transcript can hold. */
export type ChatBlock = MessageBlock | StreamBlock

export const StreamEvent = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('stream-block'),
    generationId: z.uuid(),
    block: StreamBlock,
    at: time,
  }),
  /** Appends `text` to the `text` of the text or thinking block `id` (creating an agent text block if new). */
  z.object({ type: z.literal('delta'), generationId: z.uuid(), id, text: z.string(), at: time }),
  z.object({
    type: z.literal('stream-patch'),
    generationId: z.uuid(),
    id,
    patch: z.record(z.string(), z.unknown()),
    at: time,
  }),
])
export type StreamEvent = z.infer<typeof StreamEvent>
