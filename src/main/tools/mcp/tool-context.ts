import type { Session } from '@shared/sessions'
import { notImplemented } from '../../harness/not-implemented'
import type { ChatLog, ElementResolver, JobQueue, OutputStore } from '../../harness/ports'
import type { StatePatch, ToolContext } from '../types'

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
  void deps
  return notImplemented('createContextFactory')
}
