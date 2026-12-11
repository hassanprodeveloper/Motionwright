import { z } from 'zod'
import { Job } from '@shared/jobs'
import type { JobResult, JobRunContext } from '../tools/types'
import { JobPaused } from '../tools/job-paused'
import { isoNow } from './clock'
import { background, ended, messageOf, persist, releaseSlot } from './core'
import type { QueueCore, RunningEntry } from './core'
import { pump } from './scheduler'
import { createReportThrottle } from './throttle'
import type { JobReport } from './throttle'

type Outcome = { ok: true; result: JobResult } | { ok: false; error: unknown }

/**
 * Starts one queued job (call inside the serial): checks the saved payload still fits the runner,
 * saves `running`, then calls the runner without waiting for it. The slot is held until it settles.
 */
export async function startJob(core: QueueCore, id: string): Promise<void> {
  const { deps } = core
  const job = await deps.store.get(id)
  if (!job || job.status !== 'queued') return
  const runner = deps.runners.get(job.kind)
  if (!runner) {
    await persist(core, ended(core, job, 'failed', 'No tool can run this kind of job any more.'))
    return
  }
  const parsed = runner.payload.safeParse(job.payload)
  if (!parsed.success) {
    const why = z.prettifyError(parsed.error)
    const error = `The saved job input no longer fits this version of the app: ${why}`
    await persist(core, ended(core, job, 'failed', error))
    return
  }
  const running = await persist(core, { ...job, status: 'running', startedAt: isoNow(deps.clock) })
  core.busy[job.lane] += 1
  const entry: RunningEntry = {
    id,
    lane: job.lane,
    controller: new AbortController(),
    ended: false,
    released: false,
    settled: Promise.resolve(),
  }
  entry.throttle = createReportThrottle(
    deps.clock,
    (update) => background(core, () => applyReport(core, entry, update)),
    deps.throttleMs,
  )
  core.running.set(id, entry)
  const ctx: JobRunContext = {
    job: running,
    signal: entry.controller.signal,
    sessionDir: deps.sessionDir(job.sessionId),
    dataDir: deps.dataDir,
    outputs: deps.outputs,
    elements: deps.elements,
    modulePath: deps.modulePath,
    report: entry.throttle.report,
    pauseRequested: () => entry.pauseRequested === true || core.pausedAll,
    rootJobId: await rootOf(core, job),
  }
  let run: Promise<JobResult>
  try {
    run = runner.run(parsed.data, ctx)
  } catch (error) {
    run = Promise.reject(error)
  }
  entry.settled = run.then(
    () => undefined,
    () => undefined,
  )
  run.then(
    (result) => background(core, () => settle(core, entry, { ok: true, result })),
    (error: unknown) => background(core, () => settle(core, entry, { ok: false, error })),
  )
}

/** The runner settled: free the slot (once) and start what waits. */
async function settle(core: QueueCore, entry: RunningEntry, outcome: Outcome): Promise<void> {
  entry.throttle?.stop()
  entry.clearGrace?.()
  core.running.delete(entry.id)
  releaseSlot(core, entry)
  if (!entry.ended) {
    entry.ended = true
    const job = await core.deps.store.get(entry.id)
    if (job) await persist(core, finished(core, job, outcome))
  }
  await pump(core)
}

const ResultSchema = Job.shape.result.unwrap()

/** Maps what the runner gave back to the job's final record. */
function finished(core: QueueCore, job: Job, outcome: Outcome): Job {
  if (!outcome.ok && outcome.error instanceof JobPaused) return { ...job, status: 'paused' }
  if (!outcome.ok) return ended(core, job, 'failed', messageOf(outcome.error))
  const result = ResultSchema.safeParse(outcome.result)
  if (!result.success) {
    const why = z.prettifyError(result.error)
    return ended(core, job, 'failed', `The job gave back an invalid result: ${why}`)
  }
  const done: Job = { ...ended(core, job, 'done'), result: result.data, progress: 1 }
  delete done.step
  delete done.error
  return done
}

/** Saves and pushes a report that passed the throttle, unless the job has ended meanwhile. */
async function applyReport(core: QueueCore, entry: RunningEntry, update: JobReport): Promise<void> {
  if (entry.ended) return
  const job = await core.deps.store.get(entry.id)
  if (job?.status === 'running') await persist(core, { ...job, ...update })
}

/** The first job of a retry chain (stable across automatic re-runs). */
async function rootOf(core: QueueCore, job: Job): Promise<string> {
  let current = job
  for (let i = 0; i < 10 && current.retryOf; i++) {
    const parent = await core.deps.store.get(current.retryOf)
    if (!parent) break
    current = parent
  }
  return current.id
}
