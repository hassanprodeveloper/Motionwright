import type { JobSummary } from '@shared/jobs'
import { notImplemented } from './stub'

export type QueueState = {
  /** Every job, kept live from `jobs:list` + `jobs:changed`. */
  jobs: JobSummary[]
  /** Session id → title, from `sessions:list` + `sessions:changed` (W4 channels). */
  titles: Record<string, string>
  /** When the sheet was last opened (in-memory); failures after it are highlighted. */
  seenAt?: string
  markSeen: () => void
  cancel: (jobId: string) => Promise<void>
  retry: (jobId: string) => Promise<void>
}

/** Live queue state for QueueButton/QueueSheet. Uses `invokeHarness`/`onHarnessEvent` (W4's harness-ipc). */
export function useQueue(): QueueState {
  return notImplemented('useQueue')
}

/** One job, live (`jobs:get` then `jobs:changed`); undefined until loaded or when unknown. */
export function useJob(jobId: string): JobSummary | undefined {
  return notImplemented(`useJob(${jobId})`)
}
