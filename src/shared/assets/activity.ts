import { z } from 'zod'
import { JobLane } from '../jobs'

export const RunStatus = z.enum([
  'running',
  'queued',
  'paused',
  'done',
  'stopped',
  'failed',
  'cancelled',
  'interrupted',
])
export type RunStatus = z.infer<typeof RunStatus>

export const RunStep = z.object({
  /** Milliseconds since the epoch, when known. */
  at: z.number().int().nonnegative().optional(),
  label: z.string(),
  detail: z.string().optional(),
  state: z.enum(['running', 'done', 'failed']).optional(),
  ms: z.number().int().nonnegative().optional(),
})
export type RunStep = z.infer<typeof RunStep>

/**
 * One agent turn or one job of one session (spec 053, replaces spec 037's generation runs).
 * Derived from `chat.ndjson` and the job records, never stored.
 */
export const ActivityRun = z.object({
  /** `<sessionId>:turn:<blockId>` or `job:<jobId>`. */
  id: z.string(),
  sessionId: z.uuid(),
  sessionTitle: z.string(),
  /** `action`: an app action the agent or the user did (spec 056 AC-14). */
  kind: z.enum(['turn', 'job', 'action']),
  /** Actions only: who did it. */
  actor: z.enum(['agent', 'user']).optional(),
  /** Jobs only. */
  lane: JobLane.optional(),
  status: RunStatus,
  label: z.string(),
  fraction: z.number().min(0).max(1).optional(),
  startedAt: z.number().int().nonnegative().optional(),
  endedAt: z.number().int().nonnegative().optional(),
  error: z.string().optional(),
  /** Tool calls of a turn (at most 20), or the job's current step. */
  steps: z.array(RunStep),
})
export type ActivityRun = z.infer<typeof ActivityRun>

/** Newest first, capped so the page stays light. */
export const ACTIVITY_LIMIT = 200
/** Most steps kept per run. */
export const ACTIVITY_STEP_MAX = 20

export const ActivityFilter = z.object({ sessionId: z.uuid().optional() })
