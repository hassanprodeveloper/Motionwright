import type { ChatBlock } from '@shared/chat-blocks'
import type { OutputRef, VersionId } from '@shared/outputs'
import type { ChatLog } from '../harness/ports'
import { notImplemented } from '../harness/not-implemented'
import type { SessionStore } from './store'

/** One session's saved chat, for W7's activity page (`SessionLog` in spec 053). */
export type SessionLog = { id: string; title: string; blocks: readonly ChatBlock[] }

/** Read helpers over `chat.ndjson` that W7 asked for (spec 050 AC-44..AC-47, used by spec 053). */
export type ChatReaders = {
  /** Saved patch `{ removed }` on every `output` block of `ref` whose versionId is listed. */
  markRemoved: (ref: OutputRef, versionIds: VersionId[], removed: boolean) => Promise<void>
  /** Per element id: how many sent user messages (across all sessions) mention it, one per message. */
  mentionCounts: () => Promise<Map<string, number>>
  /** True when a user text block of the session lists the attachment. */
  isSent: (sessionId: string, attachmentId: string) => Promise<boolean>
  /** One session, or every session newest activity (`updatedAt`) first, with title and folded blocks. */
  logs: (sessionId?: string) => Promise<SessionLog[]>
}

export function createChatReaders(deps: {
  store: Pick<SessionStore, 'get' | 'list'>
  chat: ChatLog
}): ChatReaders {
  const todo = (what: string) => (): never => notImplemented(`readers.${what}`)
  void deps
  return {
    markRemoved: todo('markRemoved'),
    mentionCounts: todo('mentionCounts'),
    isSent: todo('isSent'),
    logs: todo('logs'),
  }
}
