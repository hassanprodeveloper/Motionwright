import type { Session } from '@shared/sessions'
import type { ChatLog, ElementResolver, JobQueue, OutputStore } from '../../harness/ports'
import type { SessionControl, StatePatch, ToolContext } from '../types'
import { createJobTracker } from './track-job'

/** Services the tool context is built from (W4 sessions and chat, W3 queue, W7 outputs/elements, modules). */
export type ToolContextDeps = {
  dataDir: string
  sessionDir: (sessionId: string) => string
  /** W4's `SessionAccess.loadSession`; undefined when the session was deleted. */
  loadSession: (sessionId: string) => Promise<Session | undefined>
  /** W4's `updateState(sessionId, StatePatch)`: saves under the session write lock, returns the new session. */
  updateState: (sessionId: string, patch: StatePatch) => Promise<Session>
  chat: ChatLog
  /** Tools never roll back (W7's OutputService does). */
  outputs: Omit<OutputStore, 'rollback'>
  elements: ElementResolver
  jobs: Pick<JobQueue, 'enqueue' | 'get' | 'list' | 'cancel'>
  modulePath: (moduleId: string) => Promise<string | undefined>
  /** Pause, continue and stop (spec 054); wired late because the turn runner is built after the tools. */
  sessionControl?: SessionControl
  /** Injected for tests. */
  now?: () => number
  newId?: () => string
}

/**
 * Builds the ToolContext for one call (spec 048). `session` is read fresh per call and refreshed after
 * every `updateState`. `emit` → `chat.add` (returns the block id); `patchBlock` → `chat.patch`.
 * `enqueue(spec)`: forces `spec.sessionId` to this session, calls `jobs.enqueue`, then `trackJob` (job
 * block + `waitingOn`, see track-job.ts), then refreshes `ctx.session`; returns `{ jobId, position }`.
 * A queue refusal (pending cap) propagates as a thrown error, which `dispatch` turns into an `error`.
 * An unknown (deleted) session rejects with SessionGoneError; the server answers that call with
 * `{ status: 'error', error: SESSION_GONE }`.
 */
export const SESSION_GONE = 'This session no longer exists.'

export class SessionGoneError extends Error {
  constructor(readonly sessionId: string) {
    super(SESSION_GONE)
    this.name = 'SessionGoneError'
  }
}

export function createContextFactory(
  deps: ToolContextDeps,
): (sessionId: string, turnId: string, signal: AbortSignal) => Promise<ToolContext> {
  const trackJob = createJobTracker({
    loadSession: deps.loadSession,
    updateState: deps.updateState,
    chat: deps.chat,
    now: deps.now,
    newId: deps.newId,
  })
  const { enqueue, get, list, cancel } = deps.jobs

  return async (sessionId, turnId, signal) => {
    const session = await deps.loadSession(sessionId)
    if (!session) throw new SessionGoneError(sessionId)
    const ctx: ToolContext = {
      session,
      sessionDir: deps.sessionDir(sessionId),
      dataDir: deps.dataDir,
      turnId,
      signal,
      emit: async (block) => {
        await deps.chat.add(sessionId, block)
        return block.id
      },
      patchBlock: async (blockId, patch) => {
        await deps.chat.patch(sessionId, blockId, patch)
      },
      updateState: async (patch) => (ctx.session = await deps.updateState(sessionId, patch)),
      outputs: deps.outputs,
      elements: deps.elements,
      jobs: { get, list, cancel },
      enqueue: async (spec) => {
        const { job, position } = await enqueue({ ...spec, sessionId })
        await trackJob(sessionId, {
          id: job.id,
          lane: spec.lane,
          label: spec.label,
          waitedOn: spec.waitedOn,
        })
        ctx.session = (await deps.loadSession(sessionId)) ?? ctx.session
        return { jobId: job.id, position }
      },
      modulePath: deps.modulePath,
      ...(deps.sessionControl ? { sessionControl: deps.sessionControl } : {}),
    }
    return ctx
  }
}
