import { TERMINAL_JOB_STATUSES } from '@shared/jobs'
import type { Job } from '@shared/jobs'
import type { Session } from '@shared/sessions'
import { buildSystemPrompt, sessionSystemPrompt } from '../prompt/system-prompt'
import { buildBearings } from './bearings'
import type { TurnDeps } from './types'

type ContextDeps = Pick<
  TurnDeps,
  'sessionDir' | 'catalog' | 'brandSummary' | 'jobs' | 'memoryIndex'
>

const knownJobs = async (deps: Pick<TurnDeps, 'jobs'>, ids: readonly string[]): Promise<Job[]> =>
  (await Promise.all(ids.map((id) => deps.jobs.get(id)))).filter((j): j is Job => j !== undefined)

/** Waited-on jobs not known to have ended (an unknown id counts as pending). */
export const pendingWaits = async (
  deps: Pick<TurnDeps, 'jobs'>,
  session: Session,
): Promise<number> => {
  const ids = session.state.waitingOn
  const ended = (await knownJobs(deps, ids)).filter((j) => TERMINAL_JOB_STATUSES.includes(j.status))
  return ids.length - ended.length
}

/**
 * What every turn sends besides the prompt (spec 047 AC-12..AC-16): the session's pinned system prompt and
 * bearings rebuilt from the fresh `session.json`, the applied brand kit and the jobs it waits on.
 */
export async function turnContext(
  deps: ContextDeps,
  session: Session,
): Promise<{ systemPrompt: string; bearings: string }> {
  const systemPrompt = await sessionSystemPrompt(deps.sessionDir(session.id), () =>
    buildSystemPrompt(deps.catalog.packLines(), session.profile),
  )
  const kitId = session.state.brandKitId
  const brandKit = kitId ? await deps.brandSummary(kitId).catch(() => undefined) : undefined
  const waitingJobs = await knownJobs(deps, session.state.waitingOn)
  const memory = await deps.memoryIndex?.(session).catch(() => undefined)
  const bearings = buildBearings({ state: session.state, brandKit, waitingJobs, memory })
  return { systemPrompt, bearings }
}
