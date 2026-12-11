import { ACTIVITY_LIMIT, ACTIVITY_STEP_MAX } from '@shared/assets/activity'
import type { ActivityRun, RunStep } from '@shared/assets/activity'
import type { ChatBlock } from '@shared/chat-blocks'
import type { Job } from '@shared/jobs'
import { actionRun } from './action-log'
import type { ActionEntry } from './action-log'

export type SessionLog = { id: string; title: string; blocks: readonly ChatBlock[] }

const at = (n: number | undefined): { at?: number } => (n !== undefined ? { at: n } : {})

const stepOf = (b: ChatBlock): RunStep | undefined => {
  if (b.type === 'tool-call')
    return {
      ...at(b.at),
      label: b.label,
      ...(b.detail ? { detail: b.detail } : {}),
      state: b.state,
      ...(b.at !== undefined && b.endedAt !== undefined
        ? { ms: Math.max(0, b.endedAt - b.at) }
        : {}),
    }
  if (b.type === 'error') return { ...at(b.at), label: 'Error', detail: b.message, state: 'failed' }
  return undefined
}

const lastError = (blocks: readonly ChatBlock[]): string | undefined =>
  blocks.findLast((b): b is Extract<ChatBlock, { type: 'error' }> => b.type === 'error')?.message

/**
 * Turn runs of one session: each `turn` block closes a run whose steps are the `tool-call` blocks (label,
 * detail, state, ms) and `error` blocks since the previous turn block, at most ACTIVITY_STEP_MAX. Status:
 * done → done, stopped → stopped, failed → failed (error = the last error block's message). Tool calls after
 * the last turn block make one `running` run (a turn in progress).
 */
export const turnRuns = (log: SessionLog): ActivityRun[] => {
  const runs: ActivityRun[] = []
  let region: ChatBlock[] = []
  const base = { sessionId: log.id, sessionTitle: log.title, kind: 'turn' as const }
  const steps = (): RunStep[] => region.flatMap((b) => stepOf(b) ?? []).slice(0, ACTIVITY_STEP_MAX)
  for (const b of log.blocks) {
    if (b.type !== 'turn') {
      region.push(b)
      continue
    }
    const error = b.state === 'failed' ? lastError(region) : undefined
    runs.push({
      ...base,
      id: `${log.id}:turn:${b.id}`,
      status: b.state,
      label: 'Agent turn',
      startedAt: b.startedAt,
      endedAt: b.endedAt,
      ...(error ? { error } : {}),
      steps: steps(),
    })
    region = []
  }
  const open = region.filter((b) => b.type === 'tool-call')
  if (open.length) {
    const first = open[0]
    runs.push({
      ...base,
      id: `${log.id}:turn:${first?.id ?? 'open'}`,
      status: 'running',
      label: 'Agent turn',
      ...(first?.at !== undefined ? { startedAt: first.at } : {}),
      steps: steps(),
    })
  }
  return runs
}

const time = (iso: string | undefined): number | undefined => {
  const n = iso ? Date.parse(iso) : NaN
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

/** One run per job: label, lane, status, progress, step as the only step, error; times from ISO stamps. */
export const jobRun = (job: Job, sessionTitle: string | undefined): ActivityRun => {
  const startedAt = time(job.startedAt ?? job.createdAt)
  const endedAt = time(job.endedAt)
  return {
    id: `job:${job.id}`,
    sessionId: job.sessionId,
    sessionTitle: sessionTitle ?? 'Untitled chat',
    kind: 'job',
    lane: job.lane,
    status: job.status,
    label: job.label,
    ...(job.progress !== undefined ? { fraction: job.progress } : {}),
    ...(startedAt !== undefined ? { startedAt } : {}),
    ...(endedAt !== undefined ? { endedAt } : {}),
    ...(job.error ? { error: job.error } : {}),
    steps: job.step ? [{ label: job.step }] : [],
  }
}

/** All runs, newest `startedAt` first (runs without a time last), at most ACTIVITY_LIMIT. */
export const mergeRuns = (runs: readonly ActivityRun[]): ActivityRun[] =>
  [...runs].sort((a, b) => (b.startedAt ?? -1) - (a.startedAt ?? -1)).slice(0, ACTIVITY_LIMIT)

export type ActivityDeps = {
  /** Sessions with their chat blocks (W4 reads chat.ndjson). */
  logs: (sessionId?: string) => Promise<SessionLog[]>
  /** W3 `JobQueue.list`. */
  jobs: (filter?: { sessionId?: string }) => Promise<Job[]>
  /** App actions by the agent or the user (spec 056). */
  actions?: (sessionId?: string) => Promise<ActionEntry[]>
}

/** Behind `activity:list`. */
export function createActivityService(deps: ActivityDeps) {
  return {
    list: async (filter: { sessionId?: string }): Promise<ActivityRun[]> => {
      const logs = await deps.logs(filter.sessionId)
      const titles = new Map(logs.map((l) => [l.id, l.title]))
      const jobs = await deps.jobs(filter.sessionId ? { sessionId: filter.sessionId } : undefined)
      const actions = (await deps.actions?.(filter.sessionId)) ?? []
      return mergeRuns([
        ...logs.flatMap(turnRuns),
        ...jobs.map((j) => jobRun(j, titles.get(j.sessionId))),
        ...actions.map((a) => actionRun(a, titles.get(a.sessionId))),
      ])
    },
  }
}
