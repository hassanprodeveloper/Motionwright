import type { JobSummary } from '@shared/jobs'
import { notImplemented } from './stub'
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
  return notImplemented(`chipView(${label}, ${job?.id ?? '-'})`)
}
