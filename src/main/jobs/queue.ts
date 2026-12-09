import { randomUUID } from 'node:crypto'

export type JobState = 'queued' | 'running' | 'done' | 'failed' | 'cancelled'
export type JobView = {
  id: string
  kind: string
  /** What the job belongs to (a generation id). */
  key: string
  state: JobState
  done: number
  total: number
  queuedAt: number
  startedAt?: number
  endedAt?: number
  error?: string
}
export type JobContext = {
  signal: AbortSignal
  report: (p: { done: number; total: number }) => void
}
export type JobHandle = { id: string; done: Promise<void> }

type Entry = {
  view: JobView
  run: (ctx: JobContext) => Promise<unknown>
  ctrl: AbortController
  finish: () => void
}

/**
 * In-process job queue with a concurrency limit per kind (spec 047). Jobs of one kind run in order; a kind that
 * is not listed is unlimited. `done` never rejects: the outcome is in the job's state. `onChange` sees every change.
 */
export function createJobQueue(
  limits: Record<string, number>,
  onChange: (job: JobView) => void = () => undefined,
) {
  const entries: Entry[] = []
  const change = (e: Entry, p: Partial<JobView>): void => {
    Object.assign(e.view, p)
    onChange({ ...e.view })
  }
  const running = (kind: string): number =>
    entries.filter((e) => e.view.kind === kind && e.view.state === 'running').length

  async function execute(e: Entry): Promise<void> {
    change(e, { state: 'running', startedAt: Date.now() })
    try {
      await e.run({
        signal: e.ctrl.signal,
        report: (p) => {
          if (e.view.state === 'running') change(e, p)
        },
      })
      change(e, { state: e.ctrl.signal.aborted ? 'cancelled' : 'done', endedAt: Date.now() })
    } catch (error) {
      if (e.ctrl.signal.aborted) change(e, { state: 'cancelled', endedAt: Date.now() })
      else
        change(e, {
          state: 'failed',
          endedAt: Date.now(),
          error: error instanceof Error ? error.message : String(error),
        })
    }
    e.finish()
    pump()
  }

  function pump(): void {
    for (const e of entries)
      if (e.view.state === 'queued' && running(e.view.kind) < (limits[e.view.kind] ?? Infinity))
        void execute(e)
  }

  return {
    enqueue: (kind: string, key: string, run: Entry['run']): JobHandle => {
      let finish: () => void = () => undefined
      const done = new Promise<void>((resolve) => (finish = resolve))
      const view: JobView = {
        id: randomUUID(),
        kind,
        key,
        state: 'queued',
        done: 0,
        total: 0,
        queuedAt: Date.now(),
      }
      const e: Entry = { view, run, ctrl: new AbortController(), finish }
      entries.push(e)
      onChange({ ...view })
      pump()
      return { id: view.id, done }
    },
    cancel: (id: string): void => {
      const e = entries.find((x) => x.view.id === id)
      if (!e) return
      e.ctrl.abort()
      if (e.view.state === 'queued') {
        change(e, { state: 'cancelled', endedAt: Date.now() })
        e.finish()
      }
    },
    get: (id: string): JobView | undefined => entries.find((e) => e.view.id === id)?.view,
    list: (): JobView[] => entries.map((e) => ({ ...e.view })),
    /** The queued or running job of a kind for one key. */
    active: (kind: string, key: string): JobView | undefined =>
      entries.find(
        (e) =>
          e.view.kind === kind &&
          e.view.key === key &&
          (e.view.state === 'queued' || e.view.state === 'running'),
      )?.view,
  }
}
export type JobQueue = ReturnType<typeof createJobQueue>
