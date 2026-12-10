import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { PackManifest, ToolManifest } from '@shared/tools/manifest'
import type { Requirement, ToolOutcome } from '@shared/tools/manifest'
import { Session } from '@shared/sessions'
import type { ElementResolver, OutputStore } from '../../harness/ports'
import type { JobRunner, PackDefinition, ToolContext, ToolDefinition } from '../types'
import type { RequirementChecker } from './requirements'

/** Test fakes for the tool platform (spec 048). No vitest import: plain data and closures. */

type ToolOpts = Partial<z.input<typeof ToolManifest>> & {
  input?: z.ZodType
  run?: ToolDefinition['run']
}

const okRun: ToolDefinition['run'] = async () => ({ status: 'ok', summary: 'done', handles: [] })

export function fakeTool(name: string, pack: string, opts: ToolOpts = {}): ToolDefinition {
  const { input, run, ...m } = opts
  const manifest = ToolManifest.parse({
    name,
    pack,
    version: '1.0.0',
    label: `Running ${name}`,
    summary: `${name.replaceAll('_', ' ')} for tests`,
    description: `Test tool ${name}.`,
    keywords: [name.replaceAll('_', ' ')],
    examples: [`please ${name}`, `run ${name}`],
    risk: 'local',
    ...m,
  })
  return { manifest, input: input ?? z.object({ text: z.string().min(1) }), run: run ?? okRun }
}

export function fakePack(
  id: string,
  tools: ToolDefinition[],
  opts: { skill?: string; requires?: Requirement[]; runners?: JobRunner[]; summary?: string } = {},
): PackDefinition {
  return {
    manifest: PackManifest.parse({
      id,
      title: `Pack ${id}`,
      summary: opts.summary ?? `The ${id} pack for tests.`,
      tier: 'free',
      version: '1.0.0',
      requires: opts.requires ?? [],
    }),
    skill: opts.skill ?? `Skill text of ${id}.`,
    tools,
    runners: opts.runners,
  }
}

export const fakeRunner = (kind: string): JobRunner => ({
  kind,
  lane: 'render',
  payload: z.object({}),
  run: async () => ({ summary: 'ok', handles: [] }),
})

/** Every requirement met unless its id is in `missing`. */
export const fakeChecker = (missing: string[] = []): RequirementChecker => ({
  check: async (req) =>
    missing.includes(req.id) ? { met: false, fix: `Install ${req.id}.` } : { met: true },
})

const unused = (): never => {
  throw new Error('OutputStore is not used by this test')
}
export const fakeOutputs = (): OutputStore => new Proxy({} as OutputStore, { get: () => unused })
export const fakeElements = (): ElementResolver => ({
  get: unused,
  resolve: unused,
  search: unused,
})

export function fakeSession(loadedTools: string[] = []): Session {
  const now = new Date().toISOString()
  return Session.parse({
    id: randomUUID(),
    title: 'Test',
    createdAt: now,
    updatedAt: now,
    state: { loadedTools },
  })
}

/** A ToolContext whose `updateState` really patches `session` and records each patch. */
export function fakeContext(session: Session = fakeSession(), sessionDir = '/tmp/mw-fake') {
  const patches: Partial<Session['state']>[] = []
  const ctx: ToolContext = {
    session,
    sessionDir,
    dataDir: '/tmp/mw-fake-data',
    turnId: 'turn-1',
    signal: new AbortController().signal,
    emit: async () => randomUUID(),
    patchBlock: async () => undefined,
    updateState: async (patch) => {
      patches.push(patch)
      ctx.session = { ...ctx.session, state: { ...ctx.session.state, ...patch } }
      return ctx.session
    },
    outputs: fakeOutputs(),
    elements: fakeElements(),
    jobs: { get: unused, list: unused, cancel: unused },
    enqueue: async () => ({ jobId: randomUUID(), position: 0 }),
    modulePath: async () => undefined,
  }
  return { ctx, patches }
}

export const outcome = (o: ToolOutcome): ToolOutcome => o
