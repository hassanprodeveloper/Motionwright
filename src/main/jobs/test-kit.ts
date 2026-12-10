import { randomUUID } from 'node:crypto'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { z } from 'zod'
import type { Job, JobLane, LaneLimits } from '@shared/jobs'
import type { ElementResolver, OutputStore } from '../harness/ports'
import type { JobRunContext, JobRunner, JobSpec } from '../tools/types'
import type { Clock } from './clock'
import type { DeviceInfo } from './lanes'
import { createJobQueue } from './queue'
import type { JobQueueService } from './queue'
import { createRunnerRegistry } from './registry'
import { createJobStore } from './store'
import type { JobStore } from './store'

/** Test helpers for spec 049: fake clock, controllable runners, tmp data dirs. Not shipped code. */

export type FakeClock = Clock & { advance: (ms: number) => void }
export const fakeClock = (start = Date.parse('2026-12-11T10:00:00.000Z')): FakeClock => {
  let t = start
  return { now: () => t, advance: (ms) => void (t += ms) }
}

export const tmpDataDir = (): Promise<string> => mkdtemp(join(tmpdir(), 'mw-jobs-'))

export const highEndDevice: DeviceInfo = {
  cpus: 16,
  totalMemBytes: 64 * 1024 ** 3,
  freeMemBytes: 24 * 1024 ** 3,
}

export const noOutputs: OutputStore = {
  create: () => Promise.reject(new Error('outputs not used in this test')),
  addVersion: () => Promise.reject(new Error('outputs not used in this test')),
  get: () => Promise.resolve(undefined),
  list: () => Promise.resolve([]),
  rollback: () => Promise.reject(new Error('outputs not used in this test')),
  absolutePath: (s, o, r) => join('/tmp', s, o, r),
}

export const noElements: ElementResolver = {
  get: () => Promise.resolve(undefined),
  resolve: () => Promise.reject(new Error('elements not used in this test')),
  search: () => Promise.resolve([]),
}

type Result = { summary: string; handles: { outputId: string; versionId: string }[] }
type Call = {
  payload: unknown
  ctx: JobRunContext
  finish: (result: Result) => void
  fail: (error: unknown) => void
}

/** A runner whose jobs stay running until the test calls `finish` or `fail` on the call. */
export type ControlledRunner = JobRunner & { calls: Call[] }

export const TestPayload = z.object({
  name: z.string().min(1),
  frames: z.number().int().default(30),
})

export function controlledRunner(kind = 'test.work', lane: JobLane = 'still'): ControlledRunner {
  const calls: Call[] = []
  return {
    kind,
    lane,
    payload: TestPayload,
    calls,
    run: (payload, ctx) =>
      new Promise<Result>((resolve, reject) => {
        calls.push({ payload, ctx, finish: resolve, fail: reject })
      }),
  }
}

/** A runner that ends at once with `outcome`. */
export function instantRunner(kind: string, lane: JobLane, outcome: Result | Error): JobRunner {
  return {
    kind,
    lane,
    payload: TestPayload,
    run: () => (outcome instanceof Error ? Promise.reject(outcome) : Promise.resolve(outcome)),
  }
}

export const sessionA = randomUUID()
export const sessionB = randomUUID()

export const spec = (over: Partial<JobSpec> = {}): JobSpec => ({
  sessionId: sessionA,
  lane: 'still',
  kind: 'test.work',
  payload: { name: 'poster' },
  label: 'Exporting poster',
  waitedOn: true,
  ...over,
})

/** Polls until `check` is true (real timers; the queue runs on microtasks). */
export async function waitFor(check: () => boolean | Promise<boolean>, ms = 2000): Promise<void> {
  const end = Date.now() + ms
  while (!(await check())) {
    if (Date.now() > end) throw new Error('waitFor timed out')
    await new Promise((r) => setTimeout(r, 5))
  }
}

export const okResult = (): Result => ({
  summary: 'Exported 1 PNG.',
  handles: [{ outputId: randomUUID(), versionId: 'v1' }],
})

export type QueueSetup = {
  dataDir: string
  clock: FakeClock
  store: JobStore
  queue: JobQueueService
  changes: Job[]
}

/** Real store in a tmp dir, fake clock, fixed limits (`still` 1 unless given). */
export async function setupQueue(
  runners: JobRunner[],
  opts: { limits?: Partial<LaneLimits>; dataDir?: string; cancelGraceMs?: number } = {},
): Promise<QueueSetup> {
  const dataDir = opts.dataDir ?? (await tmpDataDir())
  const clock = fakeClock()
  const store = createJobStore(dataDir)
  const queue = createJobQueue({
    store,
    runners: createRunnerRegistry(runners),
    clock,
    device: () => highEndDevice,
    limits: { render: 1, still: 1, audio: 1, model: 1, ...opts.limits },
    dataDir,
    sessionDir: (id) => join(dataDir, 'sessions', id),
    outputs: noOutputs,
    elements: noElements,
    modulePath: () => Promise.resolve(undefined),
    cancelGraceMs: opts.cancelGraceMs ?? 60_000,
  })
  const changes: Job[] = []
  queue.onChange((job) => changes.push(job))
  return { dataDir, clock, store, queue, changes }
}
