import { randomUUID } from 'node:crypto'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { ChatBlock } from '@shared/chat-blocks'
import type { Element } from '@shared/elements'
import type { Job } from '@shared/jobs'
import { Session } from '@shared/sessions'
import type { SessionState } from '@shared/sessions'
import { AT, fakeElements, fakeOutputs } from './fakes-stores'
import type { FakeOutputs } from './fakes-stores'
import type { JobRunContext, JobSpec, ToolContext } from '../../types'

/** Test fakes shared by the audio, research and studio packs (spec 052). Not used by app code. */

export { element, fakeElements, fakeOutputs } from './fakes-stores'
export type { FakeOutputs } from './fakes-stores'

export type FakeCtx = ToolContext & {
  /** Current blocks (patches applied). */
  blocks: ChatBlock[]
  /** Each block as it was when emitted, before any patch. */
  emitted: ChatBlock[]
  patches: { id: string; patch: Record<string, unknown> }[]
  queued: JobSpec[]
  outputs: FakeOutputs
  /** Starts a new turn on the same session (new `turnId`). */
  nextTurn: () => void
}

type Opts = { elements?: Element[]; modules?: Record<string, string> }

export async function fakeCtx(
  state: Partial<SessionState> = {},
  opts: Opts = {},
): Promise<FakeCtx> {
  const dir = await mkdtemp(join(tmpdir(), 'mw-pack-'))
  const base = Session.parse({ id: randomUUID(), title: 'Test', createdAt: AT, updatedAt: AT })
  let session: Session = { ...base, state: { ...base.state, ...state } }
  const blocks: ChatBlock[] = []
  const emitted: ChatBlock[] = []
  const patches: { id: string; patch: Record<string, unknown> }[] = []
  const queued: JobSpec[] = []
  /** Like the real session lock: writes run one at a time, a tick apart, on the fresh state. */
  let lock: Promise<unknown> = Promise.resolve()
  const ctx: FakeCtx = {
    get session() {
      return session
    },
    sessionDir: dir,
    dataDir: join(dir, 'data'),
    turnId: randomUUID(),
    signal: new AbortController().signal,
    blocks,
    emitted,
    patches,
    queued,
    nextTurn: () => {
      ctx.turnId = randomUUID()
    },
    emit: async (b) => {
      blocks.push(b)
      emitted.push(structuredClone(b))
      return b.id
    },
    patchBlock: async (id, patch) => {
      patches.push({ id, patch })
      const i = blocks.findIndex((b) => b.id === id)
      const old = blocks[i]
      if (!old) throw new Error(`no block ${id}`)
      blocks[i] = { ...old, ...patch } as ChatBlock
    },
    updateState: (patch) => {
      const next = lock.then(async () => {
        await new Promise((r) => setTimeout(r, 1))
        const delta = typeof patch === 'function' ? patch(session.state) : patch
        session = { ...session, state: { ...session.state, ...delta } }
        return session
      })
      lock = next
      return next
    },
    outputs: fakeOutputs(dir),
    elements: fakeElements(opts.elements),
    jobs: {
      get: async () => undefined,
      list: async () => [],
      cancel: async () => Promise.reject(new Error('not in fake')),
    },
    enqueue: async (spec) => {
      queued.push(spec)
      return { jobId: randomUUID(), position: queued.length - 1 }
    },
    modulePath: async (id) => opts.modules?.[id],
  }
  return ctx
}

export function fakeRunCtx(dir: string, job: Partial<Job> = {}, opts: Opts = {}) {
  const steps: { step?: string; progress?: number }[] = []
  const outputs = fakeOutputs(dir)
  const ctx: JobRunContext = {
    job: {
      id: randomUUID(),
      sessionId: randomUUID(),
      lane: 'audio',
      kind: 'audio.voiceover',
      payload: {},
      label: 'Test job',
      status: 'running',
      waitedOn: true,
      createdAt: AT,
      ...job,
    },
    signal: new AbortController().signal,
    sessionDir: dir,
    dataDir: join(dir, 'data'),
    outputs,
    elements: fakeElements(opts.elements),
    modulePath: async (id) => opts.modules?.[id],
    report: (u) => steps.push(u),
  }
  return { ctx, steps, outputs }
}
