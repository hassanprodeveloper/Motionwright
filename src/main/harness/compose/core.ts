import { createChatLog, lastSeqSync } from '../../sessions/chat-log'
import { createChatReaders } from '../../sessions/readers'
import { toSummary } from '../../sessions/service'
import { createSessionAccess } from '../../sessions/state-access'
import { createSessionStore } from '../../sessions/store'
import { createEventBus } from '../events'
import type { HarnessDeps } from './types'

/** Session store, event bus, saved chat and its readers: what everything else is built on. */
export function composeCore(deps: HarnessDeps) {
  const { dataDir } = deps
  const store = createSessionStore(
    dataDir,
    deps.now ? () => new Date(deps.now?.() ?? 0) : undefined,
  )
  const bus = createEventBus({
    savedSeq: (sessionId) => lastSeqSync(dataDir, sessionId),
    push: deps.push,
    summaries: async () =>
      (await store.list()).filter((s) => s.parentSessionId === undefined).map(toSummary),
  })
  const chat = createChatLog({ dataDir, bus })
  const readers = createChatReaders({ store, chat })
  const access = createSessionAccess(store)
  return { store, bus, chat, readers, access }
}

export type Core = ReturnType<typeof composeCore>
