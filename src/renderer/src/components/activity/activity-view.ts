import type { ActivityRun, RunStatus } from '@shared/assets/activity'
import { pending } from '@shared/assets/pending'

export const STATUS_LABEL: Record<RunStatus, string> = {
  running: 'Running',
  queued: 'Queued',
  done: 'Done',
  stopped: 'Stopped',
  failed: 'Failed',
  cancelled: 'Cancelled',
  interrupted: 'Interrupted',
}

/** "42s", "3m 05s", "1h 02m"; undefined without both times (running uses `now`). */
export const durationText = (
  run: Pick<ActivityRun, 'startedAt' | 'endedAt' | 'status'>,
  now: number,
): string | undefined => pending('durationText', run, now)

/** One list row: title (turn: "Agent turn", job: its label), session, status label, duration, tone. */
export const activityRow = (
  run: ActivityRun,
  now: number,
): {
  id: string
  title: string
  session: string
  status: string
  duration?: string
  tone: 'neutral' | 'progress' | 'success' | 'danger'
} => pending('activityRow', run, now)

/** Session filter options: "All chats" plus each session that has runs, by title. */
export const sessionOptions = (runs: readonly ActivityRun[]): { value: string; label: string }[] =>
  pending('sessionOptions', runs)
