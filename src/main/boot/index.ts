import type { JobQueue } from '../harness/ports'
import type { SessionStore } from '../sessions/store'
import { pruneStaleTabs } from './prune-tabs'
import { resetStaleSessions } from './stale'

export type BootReport = { resetIds: string[] }

/**
 * Boot order (review round 2, spec 050 P2-2): `wipeLegacyData()` (legacy-wipe.ts) → `queue.recover()`
 * → `bootHarness()` → W1 `startAutoResume()`. This step resets stale statuses (AC-16), then prunes
 * tabs of deleted sessions (AC-18).
 */
export async function bootHarness(
  store: SessionStore,
  jobs: Pick<JobQueue, 'get'>,
): Promise<BootReport> {
  const resetIds = await resetStaleSessions(store, jobs)
  await pruneStaleTabs(store)
  return { resetIds }
}
