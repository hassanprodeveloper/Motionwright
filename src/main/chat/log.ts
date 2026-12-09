import { randomUUID } from 'node:crypto'
import type { MessageBlock } from '@shared/blocks'
import type { ChatEvent } from '@shared/chat'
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
      await store.appendChat(id, { op: 'add', block })
      emit({ type: 'block', generationId: id, block })
    },
    patch: async (id: string, blockId: string, p: Record<string, unknown>): Promise<void> => {
      await store.appendChat(id, { op: 'patch', id: blockId, patch: p })
      emit({ type: 'patch', generationId: id, id: blockId, patch: p })
    },
    /** Screen only: live progress is not worth saving. */
    live: (id: string, blockId: string, p: Record<string, unknown>): void =>
      emit({ type: 'patch', generationId: id, id: blockId, patch: p }),
    status: (id: string, status: 'idle' | 'thinking'): void =>
      emit({ type: 'status', generationId: id, status }),
  }
}
export type ChatLog = ReturnType<typeof createChatLog>
