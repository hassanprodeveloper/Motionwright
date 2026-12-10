import type { Tombstone } from '@shared/tools/manifest'
import { notImplemented } from '../../harness/not-implemented'
import type { ToolCatalog } from '../catalog'
import type { RequirementChecker } from '../catalog/requirements'
import type { Registry } from '../registry'
import type { PackDefinition } from '../types'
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
}): Promise<ToolPlatform> {
  void opts
  return notImplemented('createToolPlatform')
}
