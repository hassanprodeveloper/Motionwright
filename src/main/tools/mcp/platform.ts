import type { Tombstone } from '@shared/tools/manifest'
import { createCatalog } from '../catalog'
import type { ToolCatalog } from '../catalog'
import type { RequirementChecker } from '../catalog/requirements'
import { TOMBSTONES } from '../catalog/tombstones'
import { createDiscoveryPack } from '../discovery'
import { createRegistry } from '../registry'
import type { Registry } from '../registry'
import type { PackDefinition } from '../types'
import { createToolServer } from './server'
import type { HarnessToolServer, ToolServerDeps } from './server'

export type ToolPlatform = { registry: Registry; catalog: ToolCatalog; server: HarnessToolServer }

/**
 * Composition root of the tool platform, called once by `src/main/index.ts` in Phase 2:
 * registry([discovery pack, ...packs], tombstones) → catalog → MCP server. Throws RegistryError on a bad pack.
 */
export async function createToolPlatform(opts: {
  packs: readonly PackDefinition[]
  tombstones?: readonly Tombstone[]
  requirements: RequirementChecker
  loadSession: ToolServerDeps['loadSession']
  contextFor: ToolServerDeps['contextFor']
  hiddenFor?: ToolServerDeps['hiddenFor']
}): Promise<ToolPlatform> {
  // The discovery pack sits in the registry and reads the catalog built from it: a getter breaks the cycle.
  const wired: { registry?: Registry; catalog?: ToolCatalog } = {}
  const discovery = createDiscoveryPack(() => {
    if (!wired.registry || !wired.catalog) throw new Error('Tool platform is not wired yet.')
    return { registry: wired.registry, catalog: wired.catalog }
  })
  const registry = createRegistry([discovery, ...opts.packs], {
    tombstones: opts.tombstones ?? TOMBSTONES,
  })
  const catalog = createCatalog({ registry, requirements: opts.requirements })
  Object.assign(wired, { registry, catalog })
  const server = await createToolServer({
    registry,
    catalog,
    loadSession: opts.loadSession,
    contextFor: opts.contextFor,
    ...(opts.hiddenFor ? { hiddenFor: opts.hiddenFor } : {}),
  })
  return { registry, catalog, server }
}
