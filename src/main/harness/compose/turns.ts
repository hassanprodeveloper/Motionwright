import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { brandSummary } from '../../tools/packs/brand-kit/store'
import { resetVerifyBudgets } from '../../verify/budget'
import { startAutoResume } from '../turn/auto-resume'
import { createTurnRunner } from '../turn/runner'
import { systemClock } from '../../jobs/clock'
import type { JobHold, JobQueue } from '../ports'
import { noSystem } from '../system'
import { createAutoRetry } from '../turn/auto-retry'
import { createPauser } from '../turn/pauser'
import { createSessionWriter } from '../turn/session-writer'
import type { Assets } from './assets'
import type { Core } from './core'
import type { MemoryParts } from './memory'
import { createEngineRegistry } from './engine'
import type { composeTools } from './tools'
import type { HarnessDeps } from './types'

type Tools = Awaited<ReturnType<typeof composeTools>>

/** The turn runner on every service it needs, plus the auto-resume starter (called after boot). */
export function composeTurns(
  deps: HarnessDeps,
  core: Core,
  assets: Pick<Assets, 'resolveInput' | 'attachments'>,
  queue: JobQueue & JobHold,
  tools: Tools,
  memory: Pick<MemoryParts, 'memoryIndex'>,
) {
  const now = deps.now ?? Date.now
  const newId = deps.newId ?? randomUUID
  const writer = createSessionWriter({ sessions: core.store, bus: core.bus })
  const late: { runner?: ReturnType<typeof createTurnRunner> } = {}
  const autoRetry = createAutoRetry({
    sessions: core.store,
    writer,
    chat: core.chat,
    settings: deps.settings,
    clock: deps.clock ?? systemClock,
    system: deps.system ?? noSystem,
    retry: async (id) => {
      if (!late.runner) throw new Error('The turn runner is not ready yet.')
      await late.runner.retry(id)
    },
    newId,
  })
  const runner = createTurnRunner({
    autoRetry,
    sessions: core.store,
    sessionDir: (id) => join(deps.dataDir, 'sessions', id),
    chat: core.chat,
    bus: core.bus,
    tools: tools.platform.server,
    catalog: tools.platform.catalog,
    jobs: queue,
    engineFor: createEngineRegistry(deps.engines),
    brandSummary: brandSummary(deps.dataDir),
    memoryIndex: memory.memoryIndex,
    resolveInput: assets.resolveInput,
    attachmentRefs: assets.attachments.resolve,
    resetVerifyBudgets,
    settings: deps.settings,
    now,
    newId,
    ...(deps.throttleMs !== undefined ? { throttleMs: deps.throttleMs } : {}),
  })
  late.runner = runner
  const pauser = createPauser({
    sessions: core.store,
    writer,
    chat: core.chat,
    queue,
    runner,
    autoRetry,
    now,
    newId,
  })
  const startResume = (bootedAt?: number) =>
    startAutoResume({
      jobs: queue,
      sessions: core.store,
      runner,
      bus: core.bus,
      now,
      newId,
      bootedAt,
    })
  return { runner, startResume, autoRetry, pauser }
}
