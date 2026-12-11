import { z } from 'zod'
import { OutputHandle } from './tools/manifest'

/** Lanes of the global queue (ADR 0022). `model` is reserved for paid APIs. */
export const JobLane = z.enum(['render', 'still', 'audio', 'model'])
export type JobLane = z.infer<typeof JobLane>

export const JobStatus = z.enum([
  'queued',
  'paused',
  'running',
  'done',
  'failed',
  'cancelled',
  'interrupted',
])
export type JobStatus = z.infer<typeof JobStatus>
export const TERMINAL_JOB_STATUSES: readonly JobStatus[] = [
  'done',
  'failed',
  'cancelled',
  'interrupted',
]

export const MAX_PENDING_JOBS_PER_SESSION = 5
/** Most automatic re-runs of an interrupted resumable job (spec 054 AC-13). */
export const MAX_AUTO_ATTEMPTS = 2

/** Saved at `<data>/jobs/<id>.json`. `kind` + `payload` let a queued job be re-created after a restart. */
export const Job = z.object({
  id: z.uuid(),
  sessionId: z.uuid(),
  lane: JobLane,
  /** Key into the runner registry, for example `video.render`. */
  kind: z.string().regex(/^[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*$/),
  payload: z.unknown(),
  /** Plain words for the queue sheet, for example "Rendering Launch video". */
  label: z.string().trim().min(1).max(120),
  /** The current step, for example "Voice is being generated". */
  step: z.string().max(120).optional(),
  status: JobStatus,
  progress: z.number().min(0).max(1).optional(),
  /** The agent waits on this job; when it ends the session resumes (ADR 0022). */
  waitedOn: z.boolean(),
  createdAt: z.iso.datetime(),
  startedAt: z.iso.datetime().optional(),
  endedAt: z.iso.datetime().optional(),
  result: z
    .object({ summary: z.string().max(2000), handles: z.array(OutputHandle).default([]) })
    .optional(),
  error: z.string().max(2000).optional(),
  /** The job this one retries (a retry gets a new id). */
  retryOf: z.uuid().optional(),
  /** Automatic re-runs after a break (spec 054 AC-13); capped at MAX_AUTO_ATTEMPTS. */
  attempt: z.number().int().min(0).optional(),
})
export type Job = z.infer<typeof Job>

/** A job as the renderer sees it: no payload. */
export const JobSummary = Job.omit({ payload: true })
export type JobSummary = z.infer<typeof JobSummary>

/** Pushed on `jobs:changed` whenever a job is added or changes. */
export const JobEvent = z.object({ job: JobSummary })
export type JobEvent = z.infer<typeof JobEvent>

/** Worker counts per lane for this machine. */
export const LaneLimits = z.record(JobLane, z.number().int().min(0).max(16))
export type LaneLimits = z.infer<typeof LaneLimits>
