import type { ActivityRun, RunStatus } from '@shared/activity'

export type StatusFilter = 'all' | 'active' | 'done' | 'failed'
export type KindFilter = 'all' | 'render' | 'agent' | 'voiceover'

const ACTIVE: RunStatus[] = ['running', 'queued', 'retrying']

const isActive = (s: RunStatus) => ACTIVE.includes(s)
const isFailed = (s: RunStatus) => s === 'failed' || s === 'interrupted'

export function filterRuns(runs: ActivityRun[], status: StatusFilter, kind: KindFilter) {
  return runs.filter((r) => {
    if (kind !== 'all' && r.kind !== kind) return false
    if (status === 'active') return isActive(r.status)
    if (status === 'done') return r.status === 'done'
    if (status === 'failed') return isFailed(r.status)
    return true
  })
}

export const runCounts = (runs: ActivityRun[]) => ({
  active: runs.filter((r) => isActive(r.status)).length,
  failed: runs.filter((r) => isFailed(r.status)).length,
})

export function runTitle(r: ActivityRun): string {
  if (r.kind === 'agent') return 'Agent work'
  if (r.kind === 'voiceover') return 'Voiceover'
  if (r.media && r.media !== 'video') return 'Export'
  return r.stage === 'final' ? 'Final render' : 'Draft render'
}

export const STATUS_LABEL: Record<RunStatus, string> = {
  running: 'Running',
  queued: 'Queued',
  retrying: 'Retrying',
  done: 'Done',
  failed: 'Failed',
  cancelled: 'Cancelled',
  interrupted: 'Interrupted',
}

type Dot = {
  variant: 'success' | 'warning' | 'error' | 'accent' | 'neutral'
  isPulsing: boolean
}

export function runDot(status: RunStatus): Dot {
  if (status === 'running') return { variant: 'accent', isPulsing: true }
  if (status === 'done') return { variant: 'success', isPulsing: false }
  if (status === 'failed') return { variant: 'error', isPulsing: false }
  if (status === 'interrupted' || status === 'retrying')
    return { variant: 'warning', isPulsing: false }
  return { variant: 'neutral', isPulsing: false }
}

export function formatMs(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000))
  if (s < 60) return `${s} s`
  return `${Math.floor(s / 60)} min ${s % 60} s`
}

/** Wall time of a run; a running one counts up to `now`. Old chats without timestamps say Unknown. */
export function runDuration(r: ActivityRun, now: number): string {
  if (r.startedAt === undefined) return 'Unknown'
  if (isActive(r.status)) return formatMs(now - r.startedAt)
  return r.endedAt === undefined ? 'Unknown' : formatMs(r.endedAt - r.startedAt)
}

/** Only the newest render of a generation can be cancelled or retried: the channels act on "the" render. */
export function runActions(r: ActivityRun) {
  const render = r.kind === 'render' && r.isLatestRender
  return {
    cancel: render && (r.status === 'running' || r.status === 'queued'),
    retry:
      render && (r.status === 'failed' || r.status === 'cancelled' || r.status === 'interrupted'),
    fix: render && r.status === 'failed',
  }
}

/** The message "Fix with agent" sends into the generation's chat. */
export function fixPrompt(r: ActivityRun): string {
  const what = r.stage === 'final' ? 'final render' : 'draft render'
  return `The ${what} failed${r.error ? ` with this error:\n${r.error}` : '.'}\nPlease fix the composition and render again.`
}
