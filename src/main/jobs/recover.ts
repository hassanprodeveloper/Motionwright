import type { Job } from '@shared/jobs'
import { isTerminal } from './cancel'
import { ended, persist } from './core'
import type { QueueCore } from './core'
import { requeueResumable } from './recover-resumable'
import { pump } from './scheduler'

/** Finished job files older than this are deleted by `recover()` at boot. */
export const PRUNE_AFTER_MS = 30 * 24 * 60 * 60 * 1000

const INTERRUPTED = 'The app closed before this job finished.'
const NO_RUNNER = 'No tool can run this kind of job any more.'

const byCreated = (a: Job, b: Job): number => a.createdAt.localeCompare(b.createdAt)

/**
 * Boot, once: running → interrupted, prune old finished files, fail queued jobs whose kind is gone,
 * then start the rest oldest first. Corrupt files were already skipped by the store.
 */
export async function recover(core: QueueCore): Promise<void> {
  await core.serial.run(async () => {
    if (core.recovered) return
    core.recovered = true
    const { store, runners, clock } = core.deps
    const now = clock.now()
    const known = new Set([...core.running.keys(), ...Object.values(core.waiting).flat()])
    const queued: Job[] = []
    for (const job of await store.list()) {
      if (known.has(job.id)) continue
      if (job.status === 'running')
        await persist(core, ended(core, job, 'interrupted', INTERRUPTED))
      else if (job.status === 'paused') {
        // Held jobs stay held while their chat is paused; otherwise they carry on.
        const held = (await core.deps.recovery?.isSessionPaused?.(job.sessionId)) === true
        if (!held && runners.get(job.kind))
          queued.push(await persist(core, { ...job, status: 'queued' }))
      } else if (job.status === 'queued') {
        if (runners.get(job.kind)) queued.push(job)
        else await persist(core, ended(core, job, 'failed', NO_RUNNER))
      } else if (isTerminal(job) && job.endedAt && now - Date.parse(job.endedAt) > PRUNE_AFTER_MS)
        await store.remove(job.id)
    }
    for (const job of queued.sort(byCreated)) core.waiting[job.lane].push(job.id)
    await requeueResumable(core, await store.list())
    await pump(core)
  })
}
