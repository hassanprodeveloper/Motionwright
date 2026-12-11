import type { ActivityRun, RunStatus } from '@shared/assets/activity'

export const STATUS_LABEL: Record<RunStatus, string> = {
  running: 'Running',
  queued: 'Queued',
  paused: 'Paused',
  done: 'Done',
  stopped: 'Stopped',
  failed: 'Failed',
  cancelled: 'Cancelled',
  interrupted: 'Interrupted',
}

export type Tone = 'neutral' | 'progress' | 'success' | 'danger'

const TONE: Record<RunStatus, Tone> = {
  running: 'progress',
  queued: 'progress',
  paused: 'neutral',
  done: 'success',
  stopped: 'neutral',
  failed: 'danger',
  cancelled: 'neutral',
  interrupted: 'danger',
}

const pad = (n: number): string => String(n).padStart(2, '0')

/** "42s", "3m 05s", "1h 02m" from milliseconds. */
export const msText = (ms: number): string => {
  const s = Math.max(0, Math.round(ms / 1000))
  if (s < 60) return `${String(s)}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${String(m)}m ${pad(s % 60)}s`
  return `${String(Math.floor(m / 60))}h ${pad(m % 60)}m`
}

/** "42s", "3m 05s", "1h 02m"; undefined without both times (running uses `now`). */
export const durationText = (
  run: Pick<ActivityRun, 'startedAt' | 'endedAt' | 'status'>,
  now: number,
): string | undefined => {
  if (run.startedAt === undefined) return undefined
  const end = run.endedAt ?? (run.status === 'running' ? now : undefined)
  return end === undefined ? undefined : msText(end - run.startedAt)
}

/** An app action shows who did it: "You: ..." for a click, "Agent: ..." for a safe action (spec 056). */
const runTitle = (run: ActivityRun): string => {
  if (run.kind === 'turn') return 'Agent turn'
  if (run.kind === 'action') return `${run.actor === 'user' ? 'You' : 'Agent'}: ${run.label}`
  return run.label
}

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
  tone: Tone
} => ({
  id: run.id,
  title: runTitle(run),
  session: run.sessionTitle,
  status: STATUS_LABEL[run.status],
  duration: run.kind === 'action' ? undefined : durationText(run, now),
  tone: TONE[run.status],
})

/** Session filter options: "All chats" plus each session that has runs, by title. */
export const sessionOptions = (
  runs: readonly ActivityRun[],
): { value: string; label: string }[] => {
  const seen = new Map<string, string>()
  for (const r of runs) if (!seen.has(r.sessionId)) seen.set(r.sessionId, r.sessionTitle)
  return [
    { value: '', label: 'All chats' },
    ...[...seen]
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  ]
}
