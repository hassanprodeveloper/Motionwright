import type { AttachmentRef } from '@shared/attachments'
import type { MessageBlock } from '@shared/blocks'
import type { ChatEvent } from '@shared/chat'
import type { Agent, ModelImage, ToolHost } from '../agent/port'
import type { BrandSessionStore } from './store'

export type BrandChatDeps = {
  store: BrandSessionStore
  agent: Agent
  isReady: () => Promise<boolean>
  emit: (event: ChatEvent) => void
  context: (id: string) => Promise<string>
  tools: (
    id: string,
    io: {
      add: (b: MessageBlock) => Promise<void>
      patch: (blockId: string, p: Record<string, unknown>) => Promise<void>
      signal: AbortSignal
    },
  ) => Pick<ToolHost, 'call'>
  /** Staged images: resolved on send, shown to the model, and kept as logo candidates (spec 048). */
  attachments?: {
    resolve: (id: string, ids: readonly string[]) => Promise<AttachmentRef[]>
    modelImages: (id: string, refs: readonly AttachmentRef[]) => Promise<ModelImage[]>
  }
  /** Called with the images of a delivered message, before the turn runs (the logo candidates). */
  onImages?: (id: string, refs: readonly AttachmentRef[]) => Promise<void>
}
