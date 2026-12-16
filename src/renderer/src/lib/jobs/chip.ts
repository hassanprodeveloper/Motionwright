import type { JobSummary } from '@shared/jobs'
import { percent, statusTone, statusWord } from './words'
import type { JobTone } from './words'

/** What a `job` chat block shows inline. */
export type ChipView = {
  /** The block's label (the job's own label once loaded). */
  label: string
  /** statusWord, or "Loading" before the job is known. */
  statusWord: string
  tone: JobTone
  /** running → step (or "Starting"); failed/interrupted → error; else "". */
  detail: string
  /** Whole percent while running with known progress. */
  percent?: number
  /** "12s" or "1m 05s" since the job started; only while running (spec 062 AC-1). */
  elapsed?: string
  /** Cancel is offered while the job waits or runs; Retry once it failed or stopped. */
  canCancel: boolean
  canRetry: boolean
}

/** "12s", "1m 05s", "1h 02m": time since `startedAt` (ISO) at `now` (ms). */
export function elapsedWords(startedAt: string, now: number): string {
  const total = Math.max(0, Math.floor((now - Date.parse(startedAt)) / 1000))
  if (total < 60) return `${String(total)}s`
  const m = Math.floor(total / 60)
  if (m < 60) return `${String(m)}m ${String(total % 60).padStart(2, '0')}s`
  return `${String(Math.floor(m / 60))}h ${String(m % 60).padStart(2, '0')}m`
}

/** Pure: builds the chip from the live job (or the block label alone while loading). */
export function chipView(
  label: string,
  job: JobSummary | undefined,
  now: number = Date.now(),
): ChipView {
  if (!job)
    return {
      label,
      statusWord: 'Loading',
      tone: 'neutral',
      detail: '',
      percent: undefined,
      canCancel: false,
      canRetry: false,
    }
  const running = job.status === 'running'
  const failed = job.status === 'failed' || job.status === 'interrupted'
  return {
    label: job.label,
    statusWord: statusWord(job.status),
    tone: statusTone(job.status),
    detail: running ? (job.step ?? 'Starting') : failed ? (job.error ?? '') : '',
    percent: running ? percent(job.progress) : undefined,
    ...(running && job.startedAt ? { elapsed: elapsedWords(job.startedAt, now) } : {}),
    canCancel: running || job.status === 'queued',
    canRetry: failed,
  }
}
