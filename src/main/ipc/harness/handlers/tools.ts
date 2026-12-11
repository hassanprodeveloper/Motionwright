import type { ToolCatalog } from '../../../tools/catalog'
import { listPackStatus } from '../../../tools/catalog/pack-status'
import type { Registry } from '../../../tools/registry'
import type { HarnessHandlers } from '../register'

/** `tools:*` handlers (spec 048, W2). `tools:list` answers with `listPackStatus(registry, catalog)`. */
export const toolsHandlers = (platform: {
  registry: Registry
  catalog: ToolCatalog
}): Pick<HarnessHandlers, 'tools:list'> => ({
  'tools:list': () => listPackStatus(platform.registry, platform.catalog),
})
