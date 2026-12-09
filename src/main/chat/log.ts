import { randomUUID } from 'node:crypto'
import type { MessageBlock } from '@shared/blocks'
import type { ChatEvent } from '@shared/chat'
import type { Activity, QueueChange, TurnClock } from '@shared/blocks-stream'
import type { GenerationStore } from '../generations/store'

export const errorBlock = (message: string, canRetry: boolean): MessageBlock => ({
  type: 'error',
  id: randomUUID(),
  message,
  canRetry,
})

/** Saves chat changes to `chat.ndjson` and pushes them to the screen. */
export function createChatLog(
  store: Pick<GenerationStore, 'appendChat'>,
  emit: (event: ChatEvent) => void,
) {
  return {
    add: async (id: string, block: MessageBlock): Promise<void> => {
      const stamped = { ...block, at: block.at ?? Date.now() }
      await store.appendChat(id, { op: 'add', block: stamped })
      emit({ type: 'block', generationId: id, block: stamped })
    },
    patch: async (id: string, blockId: string, p: Record<string, unknown>): Promise<void> => {
      await store.appendChat(id, { op: 'patch', id: blockId, patch: p })
      emit({ type: 'patch', generationId: id, id: blockId, patch: p })
    },
    /** Screen only: live progress is not worth saving. */
    live: (id: string, blockId: string, p: Record<string, unknown>): void =>
      emit({ type: 'patch', generationId: id, id: blockId, patch: p }),
    status: (
      id: string,
      status: 'idle' | 'thinking',
      activity?: Activity,
      turn?: TurnClock,
    ): void =>
      emit({
        type: 'status',
        generationId: id,
        status,
        ...(activity ? { activity } : {}),
        ...(turn ? { turn } : {}),
      }),
    queueChange: (id: string, change: QueueChange): void =>
      emit({ type: 'queue', generationId: id, change }),
  }
}
export type ChatLog = ReturnType<typeof createChatLog>
