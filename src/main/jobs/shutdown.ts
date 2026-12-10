import { CANCEL_GRACE_MS, ended, persist } from './core'
import type { QueueCore } from './core'
import { stopRunner } from './cancel'

const APP_CLOSED = 'The app closed while this job was running.'

/**
 * App quit: refuse new jobs, start nothing more, abort running jobs and save them `interrupted` at
 * once. Queued jobs stay on disk for the next boot. Resolves when every runner has settled, or after
 * the grace time so quit never hangs on a stuck process.
 */
export async function shutdown(core: QueueCore): Promise<void> {
  const { done } = await core.serial.run(async () => {
    core.closed = true
    const entries = [...core.running.values()]
    for (const entry of entries) {
      if (entry.ended) continue
      stopRunner(core, entry, false)
      const job = await core.deps.store.get(entry.id)
      if (job) await persist(core, ended(core, job, 'interrupted', APP_CLOSED))
    }
    // Wrapped in an object so the serial does not wait on it (listeners and idle() keep working).
    const all = Promise.all(entries.map((e) => e.settled))
    return {
      done: new Promise<void>((resolve) => {
        const clear = core.deps.clock.setTimer(resolve, core.deps.cancelGraceMs ?? CANCEL_GRACE_MS)
        void all.then(() => {
          clear()
          resolve()
        })
      }),
    }
  })
  await done
}
