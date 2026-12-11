import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { BrandKit } from '@shared/brand-kit'
import type { Element } from '@shared/elements'
import { Session } from '@shared/sessions'
import type { Job, JobLane } from '@shared/jobs'
import type { ElementResolver } from '../../harness/ports'
import type { JobRunContext, JobSpec, ToolContext } from '../../tools/types'
import { FAKE_MODULES } from './fake-host'
import { fakeOutputs } from './fake-outputs'
import type { FakeOutputs } from './fake-outputs'

export type FakeOptions = {
  state?: Partial<Session['state']>
  /** Written to `<dataDir>/kits/<id>.json` as the real store would. */
  kits?: BrandKit[]
  /** Element id → library element (its `file` is the absolute path `resolve` returns). */
  elements?: Record<string, Element>
  missing?: string[]
  /** Reuse another context's data folder (a second session over the same kits). */
  dataDir?: string
}

const fakeElements = (elements: Record<string, Element> = {}): ElementResolver => ({
  get: async (ref) => elements[ref.id],
  resolve: async (ref) => {
    const e = elements[ref.id]
    if (!e) throw new Error(`The element ${ref.id} is gone from the library.`)
    return e.file
  },
  search: async () => Object.values(elements),
})

const modulePath =
  (missing: string[] = []) =>
  async (id: string) =>
    missing.includes(id) ? undefined : FAKE_MODULES[id]

export type FakeToolContext = ToolContext & {
  outputs: FakeOutputs
  enqueued: JobSpec[]
  statePatches: Partial<Session['state']>[]
}

/** A ToolContext over fresh temp session and data folders; enqueue and updateState are recorded. */
export async function fakeToolContext(o: FakeOptions = {}): Promise<FakeToolContext> {
  const now = new Date().toISOString()
  let session = Session.parse({
    id: randomUUID(),
    title: 'Test',
    createdAt: now,
    updatedAt: now,
    state: o.state ?? {},
  })
  const dataDir = o.dataDir ?? (await mkdtemp(join(tmpdir(), 'mw-w5-data-')))
  const sessionDir = join(dataDir, 'sessions', session.id)
  await mkdir(join(dataDir, 'kits'), { recursive: true })
  await mkdir(sessionDir, { recursive: true })
  for (const kit of o.kits ?? [])
    await writeFile(join(dataDir, 'kits', `${kit.id}.json`), JSON.stringify(kit))
  const enqueued: JobSpec[] = []
  const statePatches: Partial<Session['state']>[] = []
  const ctx: FakeToolContext = {
    session,
    sessionDir,
    dataDir,
    turnId: randomUUID(),
    signal: new AbortController().signal,
    emit: async () => randomUUID(),
    patchBlock: async () => undefined,
    updateState: async (input) => {
      const patch = typeof input === 'function' ? input(session.state) : input
      statePatches.push(patch)
      session = { ...session, state: { ...session.state, ...patch } }
      ctx.session = session
      return session
    },
    outputs: fakeOutputs(),
    elements: fakeElements(o.elements),
    jobs: {
      get: async () => undefined,
      list: async () => [],
      cancel: async () => {
        throw new Error('no jobs')
      },
    },
    enqueue: async (spec) => {
      enqueued.push(spec)
      return { jobId: randomUUID(), position: enqueued.length - 1 }
    },
    modulePath: modulePath(o.missing),
    enqueued,
    statePatches,
  }
  return ctx
}

export type FakeRunContext = JobRunContext & {
  outputs: FakeOutputs
  reports: { step?: string; progress?: number }[]
}

/** A JobRunContext sharing a tool context's folders and outputs; `payload` goes on the job. */
export function fakeRunContext(
  t: FakeToolContext,
  job: { kind: string; lane: JobLane; payload: unknown; missing?: string[] },
): FakeRunContext {
  const full: Job = {
    id: randomUUID(),
    sessionId: t.session.id,
    lane: job.lane,
    kind: job.kind,
    payload: job.payload,
    label: 'Test job',
    status: 'running',
    waitedOn: true,
    createdAt: new Date().toISOString(),
  }
  const reports: FakeRunContext['reports'] = []
  return {
    job: full,
    signal: new AbortController().signal,
    sessionDir: t.sessionDir,
    dataDir: t.dataDir,
    outputs: t.outputs,
    elements: t.elements,
    modulePath: modulePath(job.missing),
    report: (u) => reports.push(u),
    reports,
  }
}
