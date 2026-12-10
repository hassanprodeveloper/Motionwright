import { randomUUID } from 'node:crypto'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Session } from '@shared/sessions'
import type { Engine } from '../../engine/port'
import { createSessionStore } from '../../sessions/store'
import type { SessionStore } from '../../sessions/store'
import { createTurnRunner } from './runner'
import type { TurnDeps, TurnRunnerService } from './types'
import type { FakeJobs, FakeToolServer, MemoryChat, RecordingBus } from './test-fakes'
import {
  createFakeJobs,
  createFakeToolServer,
  createMemoryChat,
  createRecordingBus,
} from './test-fakes'

export type RunnerRig = {
  runner: TurnRunnerService
  deps: TurnDeps
  sessions: SessionStore
  chat: MemoryChat
  bus: RecordingBus
  tools: FakeToolServer
  jobs: FakeJobs
  dataDir: string
  packLines: string[]
  /** Session folders whose verify budget was reset, in order. */
  budgetResets: string[]
  newSession: (patch?: Partial<Session>) => Promise<Session>
}

/** A runner on a tmp data folder with a real SessionStore and in-memory fakes (spec 047 tests). */
export async function createRunnerRig(
  engineFor: (session: Session) => Engine,
  overrides: Partial<TurnDeps> = {},
): Promise<RunnerRig> {
  const dataDir = await mkdtemp(join(tmpdir(), 'mw-turn-'))
  const sessions = createSessionStore(dataDir)
  const bus = createRecordingBus()
  const chat = createMemoryChat(bus)
  const budgetResets: string[] = []
  const tools = createFakeToolServer()
  const jobs = createFakeJobs()
  const packLines = ['video: motion-graphics videos', 'image-design: posters and thumbnails']
  let clock = 1_000
  const deps: TurnDeps = {
    sessions,
    sessionDir: (id) => join(dataDir, 'sessions', id),
    chat,
    bus,
    tools,
    catalog: { packLines: () => packLines, manifests: () => [] },
    jobs,
    engineFor,
    brandSummary: async () => 'Acme: primary #c2410c, font Poppins',
    resolveInput: async (_id, prompt) => ({ text: prompt.text, images: [] }),
    resetVerifyBudgets: async (dir) => void budgetResets.push(dir),
    settings: { current: () => ({ maxConcurrentTurns: 3 }) },
    now: () => (clock += 10),
    newId: () => randomUUID(),
    throttleMs: 0,
    ...overrides,
  }
  const newSession = async (patch: Partial<Session> = {}): Promise<Session> => {
    const s = await sessions.create('Test chat')
    return Object.keys(patch).length ? sessions.update(s.id, patch) : s
  }
  return {
    runner: createTurnRunner(deps),
    deps,
    sessions,
    chat,
    bus,
    tools,
    jobs,
    dataDir,
    packLines,
    budgetResets,
    newSession,
  }
}
