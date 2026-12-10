import type { PackStatus } from '@shared/tools/pack-status'
import { notImplemented } from '../../harness/not-implemented'
import type { Registry } from '../registry'
import type { ToolCatalog } from './index'

/**
 * Answer of `tools:list`: every pack except the discovery pack, sorted by id, each tool sorted by name
 * with its availability; the pack is `ready` only when all its tools are.
 */
export async function listPackStatus(
  registry: Registry,
  catalog: ToolCatalog,
): Promise<PackStatus[]> {
  void registry
  void catalog
  return notImplemented('listPackStatus')
}
