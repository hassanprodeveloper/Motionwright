import { useCallback, useEffect, useState } from 'react'
import type { JobSummary } from '@shared/jobs'
import { invokeHarness, onHarnessEvent } from '../sessions/harness-ipc'
import { mergeListed, titlesOf, upsertJob } from './live'

export type QueueState = {
  /** Every job, kept live from `jobs:list` + `jobs:changed`. */
  jobs: JobSummary[]
  /** Session id → title, from `sessions:list` + `sessions:changed` (W4 channels). */
  titles: Record<string, string>
  /** When the sheet was last opened (in-memory); failures after it are highlighted. */
  seenAt?: string
  markSeen: () => void
  cancel: (jobId: string) => Promise<void>
  retry: (jobId: string) => Promise<void>
  /** "Pause all" is on (spec 054 AC-26). */
  pausedAll: boolean
  setPausedAll: (paused: boolean) => Promise<void>
  pauseSession: (sessionId: string) => Promise<void>
  continueSession: (sessionId: string) => Promise<void>
}

const logError = (what: string) => (error: unknown) => console.error(`[jobs] ${what}`, error)

/** Live queue state for QueueButton/QueueSheet. Uses `invokeHarness`/`onHarnessEvent` (W4's harness-ipc). */
export function useQueue(): QueueState {
  const [jobs, setJobs] = useState<JobSummary[]>([])
  const [titles, setTitles] = useState<Record<string, string>>({})
  const [seenAt, setSeenAt] = useState<string>()
  const [pausedAll, setPaused] = useState(false)

  useEffect(() => {
    let live = true
    const offJobs = onHarnessEvent('jobs:changed', ({ job }) =>
      setJobs((all) => upsertJob(all, job)),
    )
    const offSessions = onHarnessEvent('sessions:changed', ({ sessions }) =>
      setTitles(titlesOf(sessions)),
    )
    invokeHarness('jobs:list', {})
      .then((listed) => live && setJobs((pushed) => mergeListed(listed, pushed)))
      .catch(logError('jobs:list failed'))
    invokeHarness('jobs:queueState')
      .then((s) => live && setPaused(s.pausedAll))
      .catch(logError('jobs:queueState failed'))
    invokeHarness('sessions:list')
      .then((sessions) => live && setTitles(titlesOf(sessions)))
      .catch(logError('sessions:list failed'))
    return () => {
      live = false
      offJobs()
      offSessions()
    }
  }, [])

  const markSeen = useCallback(() => setSeenAt(new Date().toISOString()), [])
  const cancel = useCallback(async (jobId: string) => {
    const job = await invokeHarness('jobs:cancel', { jobId }).catch(logError('cancel failed'))
    if (job) setJobs((all) => upsertJob(all, job))
  }, [])
  const retry = useCallback(async (jobId: string) => {
    const job = await invokeHarness('jobs:retry', { jobId }).catch(logError('retry failed'))
    if (job) setJobs((all) => upsertJob(all, job))
  }, [])

  const setPausedAll = useCallback(async (paused: boolean) => {
    await invokeHarness(paused ? 'jobs:pauseAll' : 'jobs:resumeAll').catch(
      logError('pause all failed'),
    )
    setPaused(paused)
  }, [])
  const pauseSession = useCallback(async (sessionId: string) => {
    await invokeHarness('jobs:pause', { sessionId }).catch(logError('pause failed'))
  }, [])
  const continueSession = useCallback(async (sessionId: string) => {
    await invokeHarness('jobs:continue', { sessionId }).catch(logError('continue failed'))
  }, [])

  return {
    jobs,
    titles,
    seenAt,
    markSeen,
    cancel,
    retry,
    pausedAll,
    setPausedAll,
    pauseSession,
    continueSession,
  }
}

/** One job, live (`jobs:get` then `jobs:changed`); undefined until loaded or when unknown. */
export function useJob(jobId: string): JobSummary | undefined {
  // Keyed by id, so a chip that switches jobs never shows the previous job.
  const [seen, setSeen] = useState<JobSummary>()
  useEffect(() => {
    let live = true
    let pushed = false
    const off = onHarnessEvent('jobs:changed', ({ job }) => {
      if (job.id !== jobId) return
      pushed = true
      setSeen(job)
    })
    invokeHarness('jobs:get', { jobId })
      .then((found) => live && !pushed && found && setSeen(found))
      .catch(logError('jobs:get failed'))
    return () => {
      live = false
      off()
    }
  }, [jobId])
  return seen?.id === jobId ? seen : undefined
}
