import type { TabsState } from '@shared/sessions'
import type { TabsResult } from '@shared/ipc/harness/contract-sessions'
import type { SessionStore } from './store'
import { activateTab, closeTab, openTab, reorderTabs } from './tabs'
import { SessionErrors } from './types'

export type TabsServiceDeps = {
  store: Pick<SessionStore, 'get' | 'readTabs' | 'writeTabs'>
  /** Called when a tab becomes active, so the session is marked read (AC-14). */
  markRead: (id: string) => Promise<void>
  /** Pushes `sessions:changed` after a write. */
  changed: () => void
}

/** Tab strip persisted in `<data>/ui/tabs.json` (AC-10..AC-15). Uses the pure rules in `tabs.ts`. */
export type TabsService = {
  read: () => Promise<TabsState>
  /** Refuses ids of sessions that do not exist (SessionErrors.missing). */
  open: (id: string, closeId?: string) => Promise<TabsResult>
  close: (id: string) => Promise<TabsState>
  reorder: (open: string[]) => Promise<TabsState>
  activate: (id: string) => Promise<TabsState>
}

export function createTabsService(deps: TabsServiceDeps): TabsService {
  const { store } = deps
  let chain: Promise<unknown> = Promise.resolve()
  /** Tab writes are serialised so two quick clicks never lose a tab. */
  const serial = <T>(work: () => Promise<T>): Promise<T> => {
    const run = chain.then(work, work)
    chain = run.catch(() => undefined)
    return run
  }
  const save = async (tabs: TabsState): Promise<TabsState> => {
    await store.writeTabs(tabs)
    deps.changed()
    return tabs
  }

  return {
    read: () => store.readTabs(),
    open: (id, closeId) =>
      serial(async () => {
        if (!(await store.get(id))) throw new Error(SessionErrors.missing)
        const res = openTab(await store.readTabs(), id, closeId)
        if (res.kind === 'tab-limit') return res
        await save(res.tabs)
        return res
      }),
    close: (id) => serial(async () => save(closeTab(await store.readTabs(), id))),
    reorder: (open) => serial(async () => save(reorderTabs(await store.readTabs(), open))),
    activate: (id) =>
      serial(async () => {
        const tabs = await save(activateTab(await store.readTabs(), id))
        await deps.markRead(id)
        return tabs
      }),
  }
}
