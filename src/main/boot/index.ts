import type { JobQueue } from '../harness/ports'
import { notImplemented } from '../harness/not-implemented'
import type { SessionStore } from '../sessions/store'

export type BootReport = { wiped: boolean; resetIds: string[] }

/**
 * Runs once before IPC is registered (spec 050): legacy wipe (AC-17), then — after the caller ran
 * `queue.recover()` — stale status reset (AC-16) and tab pruning (AC-18).
 */
export async function bootHarness(
  dataDir: string,
  store: SessionStore,
  jobs: Pick<JobQueue, 'get'>,
): Promise<BootReport> {
  return notImplemented(`bootHarness(${dataDir}, ${typeof store}, ${typeof jobs})`)
}
