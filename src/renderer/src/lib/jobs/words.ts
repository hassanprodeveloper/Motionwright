import type { JobStatus } from '@shared/jobs'

/** Badge colour per status: only failures draw attention (Orca model). */
export type JobTone = 'neutral' | 'info' | 'success' | 'warning' | 'error'

const WORDS: Record<JobStatus, string> = {
  queued: 'Waiting',
  paused: 'Paused',
  running: 'Running',
  done: 'Done',
  failed: 'Failed',
  cancelled: 'Cancelled',
  interrupted: 'Stopped when the app closed',
}

const TONES: Record<JobStatus, JobTone> = {
  queued: 'neutral',
  paused: 'neutral',
  running: 'info',
  done: 'success',
  failed: 'error',
  cancelled: 'neutral',
  interrupted: 'warning',
}

/**
 * Plain status words for the queue sheet:
 * queued "Waiting" · running "Running" · done "Done" · failed "Failed" · cancelled "Cancelled" ·
 * interrupted "Stopped when the app closed".
 */
export function statusWord(status: JobStatus): string {
  return WORDS[status]
}

/** queued neutral · running info · done success · failed error · cancelled neutral · interrupted warning. */
export function statusTone(status: JobStatus): JobTone {
  return TONES[status]
}

/** "Waiting for 1 job ahead", "Waiting for 3 jobs ahead"; 0 → "Starting soon". */
export function waitingText(ahead: number): string {
  if (ahead <= 0) return 'Starting soon'
  return `Waiting for ${ahead} ${ahead === 1 ? 'job' : 'jobs'} ahead`
}

/** 0.456 → 46 (whole percent, 0..100); undefined stays undefined. */
export function percent(progress: number | undefined): number | undefined {
  if (progress === undefined) return undefined
  return Math.round(Math.min(1, Math.max(0, progress)) * 100)
}
