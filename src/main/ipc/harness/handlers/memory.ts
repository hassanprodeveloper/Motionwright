import type { memoryContract } from '@shared/ipc/harness/contract-memory'
import type { SessionAccess } from '../../../sessions/state-access'
import type { MemoryNotices } from '../../../memory/notices'
import type { MemoryStore } from '../../../memory/store'
import type { HarnessHandlers } from '../register'

type MemoryChannel = keyof typeof memoryContract

/** `memory:*` (spec 055). Thin: every rule lives in the store and the notices. */
export const memoryHandlers = (
  store: MemoryStore,
  notices: MemoryNotices,
  access: Pick<SessionAccess, 'updateState'>,
): Pick<HarnessHandlers, MemoryChannel> => ({
  'memory:list': () => store.list(),
  'memory:get': async ({ id }) => (await store.get(id)) ?? null,
  'memory:update': async (draft) => {
    const { memory } = await store.save(draft)
    return memory
  },
  'memory:delete': async ({ id }) => ({ deleted: (await store.forget(id)) !== undefined }),
  'memory:clear': async () => ({ count: await store.clear() }),
  'memory:undo': ({ token }) => notices.undo(token),
  'memory:setChatOff': async ({ sessionId, off }) => {
    await access.updateState(sessionId, { memoryOff: off })
  },
})
