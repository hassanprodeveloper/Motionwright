import type { JobStatus } from '@shared/jobs'
import { notImplemented } from './stub'

/** Badge colour per status: only failures draw attention (Orca model). */
export type JobTone = 'neutral' | 'info' | 'success' | 'warning' | 'error'

/**
 * Plain status words for the queue sheet:
 * queued "Waiting" · running "Running" · done "Done" · failed "Failed" · cancelled "Cancelled" ·
 * interrupted "Stopped when the app closed".
 */
export function statusWord(status: JobStatus): string {
  return notImplemented(`statusWord(${status})`)
}

/** queued neutral · running info · done success · failed error · cancelled neutral · interrupted warning. */
export function statusTone(status: JobStatus): JobTone {
  return notImplemented(`statusTone(${status})`)
}

/** "Waiting for 1 job ahead", "Waiting for 3 jobs ahead"; 0 → "Starting soon". */
export function waitingText(ahead: number): string {
  return notImplemented(`waitingText(${ahead})`)
}

/** 0.456 → 46 (whole percent, 0..100); undefined stays undefined. */
export function percent(progress: number | undefined): number | undefined {
  return notImplemented(`percent(${progress ?? '-'})`)
}
