import type { SessionStore } from '../sessions/store'
import { pruneTabs } from '../sessions/tabs'

/** AC-18: drops tabs of deleted sessions (see `pruneTabs`) and writes the result only when it changed. */
export async function pruneStaleTabs(
  store: Pick<SessionStore, 'list' | 'readTabs' | 'writeTabs'>,
): Promise<void> {
  const tabs = await store.readTabs()
  const existing = new Set((await store.list()).map((s) => s.id))
  const next = pruneTabs(tabs, existing)
  if (next.open.length !== tabs.open.length || next.active !== tabs.active) {
    await store.writeTabs(next)
  }
}
