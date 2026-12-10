import type { Job } from '@shared/jobs'
import type { SessionState } from '@shared/sessions'
import { notImplemented } from '../not-implemented'

/** Largest bearings text in characters (about 1.5k tokens). */
export const BEARINGS_MAX = 6000

export type BearingsInput = {
  state: SessionState
  /** Brand kit summary (W5); undefined = no kit attached or the kit is gone. */
  brandKit?: string
  /** Jobs in `state.waitingOn`, as far as the queue still knows them. */
  waitingJobs?: Pick<Job, 'id' | 'label' | 'status'>[]
}

/**
 * The bearings sent with every turn (spec 047 AC-14..AC-16, ADR 0023), built only from `session.json` and
 * the brand kit, never from chat. Sections in this order, each with its heading line:
 * `Brief:` (or "(none)"), `Brand kit:` (summary or "none"), `Plan:` (`- [x]`/`- [ ]` per step, omitted when
 * empty), `Notes:` (one `- ` line each, omitted when empty), `Loaded tools:` (comma list or "core only"),
 * `Waiting on jobs:` (`- <label> (<status>, <id>)`, omitted when empty).
 * Never longer than BEARINGS_MAX: drops the oldest notes first, then cuts the brief and marks the cut with
 * "…(shortened)".
 */
export const buildBearings: (input: BearingsInput) => string = () => notImplemented('buildBearings')
