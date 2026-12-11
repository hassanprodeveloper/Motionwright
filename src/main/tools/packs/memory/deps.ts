import type { ChatBlock } from '@shared/chat-blocks'
import type { MemoryMode } from '@shared/memory'
import { notImplemented } from '../../../harness/not-implemented'
import type { MemoryChange } from '../../../memory/notices'
import type { MemoryStore } from '../../../memory/store'
import type { ToolContext } from '../../types'

export type MemoryEvent = MemoryChange

/** What the memory tools need beyond `ToolContext` (spec 055). */
export type MemoryDeps = {
  store: Pick<MemoryStore, 'list' | 'get' | 'save' | 'forget'>
  /** The app-wide memory setting right now. */
  mode: () => MemoryMode
  /** The chat blocks of a session, to tell whether this turn read outside content. */
  chatBlocks: (sessionId: string) => Promise<ChatBlock[]>
  /** Posts the chat notice with Undo; absent in tests that do not care. */
  announce?: (ctx: ToolContext, event: MemoryEvent) => Promise<void>
}

export const liveMemoryDeps: MemoryDeps = {
  store: {
    list: () => notImplemented('memory store'),
    get: () => notImplemented('memory store'),
    save: () => notImplemented('memory store'),
    forget: () => notImplemented('memory store'),
  },
  mode: () => notImplemented('memory mode'),
  chatBlocks: () => notImplemented('memory chat'),
}
