import { TOMBSTONE, fixturePacks } from '../catalog/catalog-fixture'
import { fakeChecker } from '../catalog/fakes'
import { createCatalog } from '../catalog'
import type { ToolCatalog } from '../catalog'
import { createRegistry } from '../registry'
import type { Registry } from '../registry'
import type { PackDefinition, ToolDefinition } from '../types'
import { createDiscoveryPack } from './index'

/** Registry (discovery + fixture packs) and catalog, wired like `createToolPlatform` (spec 048 tests). */
export function discoveryFixture(missing = ['speech'], extra: PackDefinition[] = []) {
  const wired: { registry?: Registry; catalog?: ToolCatalog } = {}
  const discovery = createDiscoveryPack(() => {
    if (!wired.registry || !wired.catalog) throw new Error('discovery used before wiring')
    return { registry: wired.registry, catalog: wired.catalog }
  })
  const registry = createRegistry([discovery, ...fixturePacks(), ...extra], {
    tombstones: [TOMBSTONE],
  })
  const catalog = createCatalog({ registry, requirements: fakeChecker(missing) })
  Object.assign(wired, { registry, catalog })
  const tool = (name: string): ToolDefinition => {
    const t = discovery.tools.find((d) => d.manifest.name === name)
    if (!t) throw new Error(name)
    return t
  }
  return {
    registry,
    catalog,
    discovery,
    find: tool('tools_find'),
    load: tool('tools_load'),
    run: tool('tools_run'),
  }
}
