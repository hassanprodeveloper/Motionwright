import type { Job } from '@shared/jobs'
import { notImplemented } from '../harness/not-implemented'

/**
 * Jobs on disk: one file per job at `<data>/jobs/<id>.json` (ADR 0022, files only per ADR 0002).
 * Writes go to `<id>.json.tmp` then rename, so a crash never leaves half a file.
 */
export type JobStore = {
  /** Validates with the `Job` schema (throws on an invalid job), then writes. */
  save: (job: Job) => Promise<void>
  /** `undefined` when missing or unreadable. */
  get: (id: string) => Promise<Job | undefined>
  /** Every readable job; corrupt files and leftover `.tmp` files are skipped. Order not defined. */
  list: () => Promise<Job[]>
  /** Deletes the job file (pruning); a missing file is fine. */
  remove: (id: string) => Promise<void>
}

export function createJobStore(dataDir: string): JobStore {
  return notImplemented(`createJobStore(${dataDir})`)
}
