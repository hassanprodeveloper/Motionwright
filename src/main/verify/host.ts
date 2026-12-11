import { notImplemented } from '../harness/not-implemented'

/**
 * What the creative packs need besides the kernel ToolContext/JobRunContext (spec 051): only a process runner
 * and a clock. Data dir, elements and module paths come from the context (kernel v2).
 */
export type ProcessResult = { code: number | null; stdout: string; stderr: string }

/** Runs one program to the end. Tests pass a fake; the real one kills the process tree on abort. */
export type RunProcess = (
  cmd: { file: string; args: string[]; env?: Record<string, string | undefined> },
  opts: { signal: AbortSignal; onLine?: (line: string) => void },
) => Promise<ProcessResult>

export type CreativeHost = { run: RunProcess; now: () => Date }

/** Placeholder so `pack` exports load at import time; `run` throws until Phase 2 wires `processHost`. */
export const unwiredHost: CreativeHost = {
  run: () => notImplemented('creative host: run'),
  now: () => new Date(),
}
