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
}

/** Pure: builds the chip from the live job (or the block label alone while loading). */
export function chipView(label: string, job: JobSummary | undefined): ChipView {
  if (!job) return { label, statusWord: 'Loading', tone: 'neutral', detail: '', percent: undefined }
  const running = job.status === 'running'
  const failed = job.status === 'failed' || job.status === 'interrupted'
  return {
    label: job.label,
    statusWord: statusWord(job.status),
    tone: statusTone(job.status),
    detail: running ? (job.step ?? 'Starting') : failed ? (job.error ?? '') : '',
    percent: running ? percent(job.progress) : undefined,
  }
}
