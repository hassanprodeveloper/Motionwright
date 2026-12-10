import type { TabsState } from '@shared/sessions'
import type { TabsResult } from '@shared/ipc/harness/contract-sessions'
import { notImplemented } from '../harness/not-implemented'
import type { SessionStore } from './store'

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
  const todo = (what: string) => (): never => notImplemented(`tabs.${what}`)
  void deps
  return {
    read: todo('read'),
    open: todo('open'),
    close: todo('close'),
    reorder: todo('reorder'),
    activate: todo('activate'),
  }
}
