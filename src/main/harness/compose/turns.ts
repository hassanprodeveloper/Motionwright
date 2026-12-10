import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { brandSummary } from '../../tools/packs/brand-kit/store'
import { resetVerifyBudgets } from '../../verify/budget'
import { startAutoResume } from '../turn/auto-resume'
import { createTurnRunner } from '../turn/runner'
import type { JobQueue } from '../ports'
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
  queue: JobQueue,
  tools: Tools,
  memory: Pick<MemoryParts, 'memoryIndex'>,
) {
  const now = deps.now ?? Date.now
  const newId = deps.newId ?? randomUUID
  const runner = createTurnRunner({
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
  const startResume = () =>
    startAutoResume({ jobs: queue, sessions: core.store, runner, bus: core.bus, now, newId })
  return { runner, startResume }
}
