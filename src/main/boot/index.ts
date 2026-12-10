import { notImplemented } from '../harness/not-implemented'
import type { SessionStore } from '../sessions/store'

export type BootReport = { wiped: boolean; resetIds: string[] }

/**
 * Runs once before IPC is registered (spec 050): legacy wipe (AC-17), stale status reset (AC-16),
 * tab pruning (AC-18), in that order. The job queue's own `recover()` is called by W3's wiring.
 */
export async function bootHarness(dataDir: string, store: SessionStore): Promise<BootReport> {
  return notImplemented(`bootHarness(${dataDir}, ${typeof store})`)
}
