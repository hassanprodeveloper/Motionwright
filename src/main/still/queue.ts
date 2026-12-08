import type { StillExporter, StillRequest } from './port'

export type StillUpdate = { state: 'queued' } | { state: 'running'; index?: number; total?: number }
export type StillOutcome =
  | { state: 'done'; files: string[]; output: string }
  | { state: 'failed'; error: string }
  | { state: 'cancelled' }

type Job = {
  id: string
  request: Omit<StillRequest, 'signal'>
  onUpdate: (update: StillUpdate) => void
  ctrl: AbortController
  resolve: (outcome: StillOutcome) => void
}

export type StillQueue = {
  /** Resolves when the export ends. Exports run one at a time, in order. */
  run: (
    id: string,
    request: Omit<StillRequest, 'signal'>,
    onUpdate: (update: StillUpdate) => void,
  ) => Promise<StillOutcome>
  cancel: (id: string) => void
  cancelAll: () => void
  /** True while the export is queued or running. */
  isBusy: (id: string) => boolean
}

/** One still export at a time (the same rule as the render queue). Pure logic: the process lives in the adapter. */
export function createStillQueue(exporter: StillExporter): StillQueue {
  const waiting: Job[] = []
  let current: Job | undefined

  async function execute(job: Job): Promise<StillOutcome> {
    job.onUpdate({ state: 'running' })
    for await (const e of exporter.export({ ...job.request, signal: job.ctrl.signal })) {
      if (e.type === 'progress') job.onUpdate({ state: 'running', index: e.index, total: e.total })
      else if (job.ctrl.signal.aborted) return { state: 'cancelled' }
      else if (e.type === 'done') return { state: 'done', files: e.files, output: e.output }
      else return { state: 'failed', error: e.error }
    }
    return job.ctrl.signal.aborted
      ? { state: 'cancelled' }
      : { state: 'failed', error: 'The export ended without a result.' }
  }

  async function pump(): Promise<void> {
    if (current) return
    const job = waiting.shift()
    if (!job) return
    current = job
    const outcome = await execute(job).catch((e: unknown): StillOutcome => ({
      state: 'failed',
      error: String(e),
    }))
    current = undefined
    job.resolve(outcome)
    void pump()
  }

  return {
    run: (id, request, onUpdate) =>
      new Promise((resolve) => {
        waiting.push({ id, request, onUpdate, ctrl: new AbortController(), resolve })
        if (current) onUpdate({ state: 'queued' })
        void pump()
      }),
    cancel: (id) => {
      if (current?.id === id) current.ctrl.abort()
      const i = waiting.findIndex((j) => j.id === id)
      if (i >= 0) waiting.splice(i, 1)[0]?.resolve({ state: 'cancelled' })
    },
    cancelAll: () => {
      current?.ctrl.abort()
      for (const j of waiting.splice(0)) j.resolve({ state: 'cancelled' })
    },
    isBusy: (id) => current?.id === id || waiting.some((j) => j.id === id),
  }
}
