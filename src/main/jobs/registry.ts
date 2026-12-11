import type { JobRunner } from '../tools/types'

/** Job kind → runner. Built at boot from every pack's `runners` (spec 049). */
export type RunnerRegistry = {
  get: (kind: string) => JobRunner | undefined
  kinds: () => string[]
}

/** Throws when two runners claim the same `kind`. */
export function createRunnerRegistry(runners: readonly JobRunner[]): RunnerRegistry {
  const byKind = new Map<string, JobRunner>()
  for (const r of runners) {
    if (byKind.has(r.kind)) throw new Error(`Two job runners claim the kind "${r.kind}".`)
    byKind.set(r.kind, r)
  }
  return { get: (kind) => byKind.get(kind), kinds: () => [...byKind.keys()] }
}
