import type { Clock } from './clock'
import { notImplemented } from '../harness/not-implemented'

export type JobReport = { step?: string; progress?: number }

/** Progress-only reports reach the queue sheet at most this often per job. */
export const PROGRESS_THROTTLE_MS = 250

export type ReportThrottle = {
  /** What a runner calls (`JobRunContext.report`). */
  report: (update: JobReport) => void
  /** After this, reports are ignored (the job ended or was cancelled). */
  stop: () => void
}

/**
 * Coalesces runner reports before they are saved and pushed:
 * - a new `step` text is passed on at once (with the latest progress);
 * - progress-only updates pass at most once per `intervalMs` (leading edge); the rest are dropped,
 *   the job's final state overwrites them anyway;
 * - progress is clamped to 0..1; NaN is ignored; steps are cut to 120 chars (Job schema).
 */
export function createReportThrottle(
  clock: Clock,
  emit: (update: JobReport) => void,
  intervalMs: number = PROGRESS_THROTTLE_MS,
): ReportThrottle {
  return notImplemented(`createReportThrottle(${intervalMs}, ${typeof clock}, ${typeof emit})`)
}
