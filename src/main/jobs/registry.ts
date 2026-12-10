import type { JobRunner } from '../tools/types'
import { notImplemented } from '../harness/not-implemented'

/** Job kind → runner. Built at boot from every pack's `runners` (spec 049). */
export type RunnerRegistry = {
  get: (kind: string) => JobRunner | undefined
  kinds: () => string[]
}

/** Throws when two runners claim the same `kind`. */
export function createRunnerRegistry(runners: readonly JobRunner[]): RunnerRegistry {
  return notImplemented(`createRunnerRegistry(${runners.length})`)
}
