import type { Clock } from './clock'

export type JobReport = { step?: string; progress?: number }

/** Progress-only reports reach the queue sheet at most this often per job. */
export const PROGRESS_THROTTLE_MS = 250
const STEP_MAX = 120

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
  let stopped = false
  let step: string | undefined
  let progress: number | undefined
  let lastPassAt: number | undefined

  const pass = (update: JobReport): void => {
    lastPassAt = clock.now()
    emit(update)
  }

  return {
    report: (update) => {
      if (stopped) return
      const p = update.progress
      const hasProgress = typeof p === 'number' && !Number.isNaN(p)
      if (hasProgress) progress = Math.min(1, Math.max(0, p))
      const nextStep = update.step?.slice(0, STEP_MAX)
      if (nextStep !== undefined && nextStep !== step) {
        step = nextStep
        pass(progress === undefined ? { step } : { step, progress })
        return
      }
      if (!hasProgress) return
      if (lastPassAt !== undefined && clock.now() - lastPassAt < intervalMs) return
      pass({ progress })
    },
    stop: () => {
      stopped = true
    },
  }
}
