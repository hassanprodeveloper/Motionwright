import type { ChatBlock } from '@shared/chat-blocks'
import type { OutputRef, VersionId } from '@shared/outputs'
import type { ChatLog } from '../harness/ports'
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

type TextBlock = Extract<ChatBlock, { type: 'text' }>
const userTexts = (list: readonly ChatBlock[]): TextBlock[] =>
  list.filter((b): b is TextBlock => b.type === 'text' && b.role === 'user')

export function createChatReaders(deps: {
  store: Pick<SessionStore, 'get' | 'list'>
  chat: ChatLog
}): ChatReaders {
  const { store, chat } = deps
  return {
    markRemoved: async (ref, versionIds, removed) => {
      const { blocks } = await chat.read(ref.sessionId)
      for (const b of blocks) {
        if (b.type !== 'output' || b.outputId !== ref.outputId) continue
        if (!versionIds.includes(b.versionId)) continue
        await chat.patch(ref.sessionId, b.id, { removed })
      }
    },
    mentionCounts: async () => {
      const counts = new Map<string, number>()
      for (const s of await store.list()) {
        for (const msg of userTexts((await chat.read(s.id)).blocks)) {
          for (const id of new Set((msg.mentions ?? []).map((m) => m.id))) {
            counts.set(id, (counts.get(id) ?? 0) + 1)
          }
        }
      }
      return counts
    },
    isSent: async (sessionId, attachmentId) => {
      const { blocks } = await chat.read(sessionId)
      return userTexts(blocks).some((b) => (b.attachments ?? []).some((a) => a.id === attachmentId))
    },
    logs: async (sessionId) => {
      const sessions =
        sessionId === undefined
          ? await store.list()
          : [await store.get(sessionId)].filter((s) => s !== undefined)
      return Promise.all(
        sessions.map(async (s) => ({
          id: s.id,
          title: s.title,
          blocks: (await chat.read(s.id)).blocks,
        })),
      )
    },
  }
}
