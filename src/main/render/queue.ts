import type { Renderer, RenderRequest } from './port'

export type JobUpdate =
  { state: 'queued' } | { state: 'running'; fraction?: number; stage?: string }
export type JobOutcome =
  { state: 'done'; outFile: string } | { state: 'failed'; error: string } | { state: 'cancelled' }

type Job = {
  id: string
  request: Omit<RenderRequest, 'signal'>
  onUpdate: (update: JobUpdate) => void
  ctrl: AbortController
  resolve: (outcome: JobOutcome) => void
}

export type RenderQueue = {
  /** Resolves when the job ends. Jobs run one at a time, in order. */
  run: (
    id: string,
    request: Omit<RenderRequest, 'signal'>,
    onUpdate: (update: JobUpdate) => void,
  ) => Promise<JobOutcome>
  cancel: (id: string) => void
  cancelAll: () => void
  /** True while the job is queued or running. */
  isBusy: (id: string) => boolean
}

/** One render at a time per app (spec 004). Pure logic: process handling lives in the Renderer adapter. */
export function createRenderQueue(renderer: Renderer): RenderQueue {
  const waiting: Job[] = []
  let current: Job | undefined

  async function execute(job: Job): Promise<JobOutcome> {
    job.onUpdate({ state: 'running' })
    for await (const e of renderer.render({ ...job.request, signal: job.ctrl.signal })) {
      if (e.type === 'progress')
        job.onUpdate({ state: 'running', fraction: e.fraction, stage: e.stage })
      else if (job.ctrl.signal.aborted) return { state: 'cancelled' }
      else if (e.type === 'done') return { state: 'done', outFile: e.outFile }
      else return { state: 'failed', error: e.error }
    }
    return job.ctrl.signal.aborted
      ? { state: 'cancelled' }
      : { state: 'failed', error: 'The render ended without a result.' }
  }

  async function pump(): Promise<void> {
    if (current) return
    const job = waiting.shift()
    if (!job) return
    current = job
    const outcome = await execute(job).catch((e: unknown): JobOutcome => ({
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
