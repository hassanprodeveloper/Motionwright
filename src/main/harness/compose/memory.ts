import type { Session } from '@shared/sessions'
import { memoryIndexText } from '../../memory/index-text'
import { effectiveMode } from '../../memory/mode'
import { createMemoryNotices } from '../../memory/notices'
import { createMemoryStore } from '../../memory/store'
import type { Core } from './core'
import type { HarnessDeps } from './types'

const WRITE_TOOLS = ['memory_save', 'memory_forget'] as const
const ALL_TOOLS = [...WRITE_TOOLS, 'memory_read'] as const

/** The memory store plus what the turn runner and the tool server ask of it (spec 055). */
export function composeMemory(deps: HarnessDeps, core: Pick<Core, 'chat'>) {
  const store = createMemoryStore({
    dataDir: deps.dataDir,
    ...(deps.now ? { now: () => new Date(deps.now?.() ?? 0) } : {}),
    ...(deps.newId ? { newId: deps.newId } : {}),
  })
  const mode = () => deps.settings.current().memory
  const notices = createMemoryNotices({
    dataDir: deps.dataDir,
    chat: core.chat,
    store,
    ...(deps.now ? { now: deps.now } : {}),
    ...(deps.newId ? { newId: deps.newId } : {}),
  })
  return {
    store,
    notices,
    mode,
    /** The `<memory>` bearings text; undefined when memory is off for the session or empty. */
    memoryIndex: async (session: Session): Promise<string | undefined> =>
      effectiveMode(mode(), session.state) === 'off'
        ? undefined
        : memoryIndexText((await store.list()).memories),
    /** Memory tools left out of the session's tool list: all when off, the writers when read-only. */
    hiddenFor: (session: Session): readonly string[] => {
      const m = effectiveMode(mode(), session.state)
      return m === 'off' ? ALL_TOOLS : m === 'read-only' ? WRITE_TOOLS : []
    },
  }
}

export type MemoryParts = ReturnType<typeof composeMemory>
