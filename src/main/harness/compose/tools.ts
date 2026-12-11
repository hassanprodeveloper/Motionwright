import { join } from 'node:path'
import { createRequirementChecker } from '../../tools/catalog/requirements'
import { createToolPlatform } from '../../tools/mcp/platform'
import { createContextFactory } from '../../tools/mcp/tool-context'
import { createJobTracker } from '../../tools/mcp/track-job'
import type { PackDefinition, SessionControl } from '../../tools/types'
import type { JobQueue } from '../ports'
import type { Assets } from './assets'
import type { Core } from './core'
import type { MemoryParts } from './memory'
import type { HarnessDeps } from './types'

/**
 * The tool platform (registry, catalog, MCP server) and the job tracker, on the session access, the chat
 * log, the queue, outputs and elements. `trackJob` is also the `jobs:retry` hook.
 */
export async function composeTools(
  deps: HarnessDeps,
  core: Core,
  assets: Pick<Assets, 'outputFiles' | 'elements'>,
  queue: JobQueue,
  packs: readonly PackDefinition[],
  memory: Pick<MemoryParts, 'hiddenFor'>,
  sessionControl?: SessionControl,
) {
  const { access, chat } = core
  const modulePath = (id: string) => deps.modules.pathOf(id)
  const requirements = createRequirementChecker({
    module: async (id) => (await modulePath(id)) !== undefined,
    setting: async (id) => id === 'research' && deps.settings.current().researchEnabled,
    credential: async () => false,
  })
  const platform = await createToolPlatform({
    packs,
    hiddenFor: memory.hiddenFor,
    requirements,
    loadSession: access.loadSession,
    contextFor: createContextFactory({
      dataDir: deps.dataDir,
      sessionDir: (id) => join(deps.dataDir, 'sessions', id),
      loadSession: access.loadSession,
      updateState: access.updateState,
      chat,
      outputs: assets.outputFiles,
      elements: assets.elements,
      jobs: queue,
      modulePath,
      ...(sessionControl ? { sessionControl } : {}),
      ...(deps.now ? { now: deps.now } : {}),
      ...(deps.newId ? { newId: deps.newId } : {}),
    }),
  })
  const trackJob = createJobTracker({
    loadSession: access.loadSession,
    updateState: access.updateState,
    chat,
    ...(deps.now ? { now: deps.now } : {}),
    ...(deps.newId ? { newId: deps.newId } : {}),
  })
  return { platform, trackJob }
}
