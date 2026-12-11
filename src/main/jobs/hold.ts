import type { Job } from '@shared/jobs'
import { persist } from './core'
import type { QueueCore } from './core'
import { pump } from './scheduler'

const byCreated = (a: Job, b: Job): number => a.createdAt.localeCompare(b.createdAt)

/**
 * Holds a session's jobs (spec 054 AC-21; call inside the serial): queued jobs get status `paused` and keep
 * their place (`createdAt` orders them on release). A running resumable job is asked to stop at its next
 * part boundary; a running job that cannot resume simply finishes.
 */
export async function pauseSessionLocked(core: QueueCore, sessionId: string): Promise<void> {
  for (const job of await core.deps.store.list()) {
    if (job.sessionId !== sessionId) continue
    if (job.status === 'queued') {
      const waiting = core.waiting[job.lane]
      const at = waiting.indexOf(job.id)
      if (at >= 0) waiting.splice(at, 1)
      await persist(core, { ...job, status: 'paused' })
    } else if (job.status === 'running') askToStop(core, job)
  }
}

/** A running job whose runner is resumable gets the pause request (`ctx.pauseRequested()`). */
function askToStop(core: QueueCore, job: Job): void {
  const entry = core.running.get(job.id)
  if (entry && core.deps.runners.get(job.kind)?.resumable) entry.pauseRequested = true
}

/** Releases a session's held jobs in their original order and starts what the lanes allow. */
export async function releaseSessionLocked(core: QueueCore, sessionId: string): Promise<void> {
  for (const entry of core.running.values()) entry.pauseRequested = false
  await release(core, (job) => job.sessionId === sessionId)
}

/** "Pause all" (spec 054 AC-26): nothing new starts; running resumable jobs stop at a part boundary. */
export async function pauseAllLocked(core: QueueCore): Promise<void> {
  core.pausedAll = true
  for (const job of await core.deps.store.list()) if (job.status === 'running') askToStop(core, job)
}

/** Lifts "pause all" and releases held jobs of sessions that are not paused one by one. */
export async function resumeAllLocked(core: QueueCore): Promise<void> {
  core.pausedAll = false
  for (const entry of core.running.values()) entry.pauseRequested = false
  const isPaused = core.deps.recovery?.isSessionPaused
  const held = new Set<string>()
  for (const job of await core.deps.store.list())
    if (job.status === 'paused' && isPaused && (await isPaused(job.sessionId)))
      held.add(job.sessionId)
  await release(core, (job) => !held.has(job.sessionId))
}

/** Puts held jobs back in their lanes, oldest first, and starts what the lanes allow. */
async function release(core: QueueCore, pick: (job: Job) => boolean): Promise<void> {
  const all = await core.deps.store.list()
  const held = all.filter((j) => j.status === 'paused' && pick(j)).sort(byCreated)
  const at = new Map(all.map((j) => [j.id, j.createdAt]))
  for (const job of held) {
    await persist(core, { ...job, status: 'queued' })
    core.waiting[job.lane].push(job.id)
  }
  for (const lane of new Set(held.map((j) => j.lane)))
    core.waiting[lane].sort((a, b) => (at.get(a) ?? '').localeCompare(at.get(b) ?? ''))
  await pump(core)
}
