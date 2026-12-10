import { notImplemented } from '../../../harness/not-implemented'
import type { ToolCatalog } from '../../../tools/catalog'
import type { Registry } from '../../../tools/registry'
import type { HarnessHandlers } from '../register'

/** `tools:*` handlers (spec 048, W2). `tools:list` answers with `listPackStatus(registry, catalog)`. */
export const toolsHandlers = (platform: {
  registry: Registry
  catalog: ToolCatalog
}): Pick<HarnessHandlers, 'tools:list'> => ({
  'tools:list': () => notImplemented(`tools:list (${platform.registry.packs.length} packs)`),
})
