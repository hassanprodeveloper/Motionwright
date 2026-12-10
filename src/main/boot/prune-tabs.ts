import { notImplemented } from '../harness/not-implemented'
import type { SessionStore } from '../sessions/store'

/** AC-18: drops tabs of deleted sessions (see `pruneTabs`) and writes the result only when it changed. */
export async function pruneStaleTabs(
  store: Pick<SessionStore, 'list' | 'readTabs' | 'writeTabs'>,
): Promise<void> {
  return notImplemented(`pruneStaleTabs(${typeof store})`)
}
