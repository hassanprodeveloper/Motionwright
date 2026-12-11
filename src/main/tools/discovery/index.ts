import { defineTool } from '../types'
import type { PackDefinition } from '../types'
import type { ToolCatalog } from '../catalog'
import type { Registry } from '../registry'
import { runFind } from './find'
import { runLoad } from './load'
import { runRun } from './run'
import {
  DISCOVERY_PACK,
  DISCOVERY_SKILL,
  FIND_MANIFEST,
  LOAD_MANIFEST,
  RUN_MANIFEST,
} from './manifests'
import { FindInput, LoadInput, RunInput } from './schemas'

export type DiscoveryDeps = { catalog: ToolCatalog; registry: Registry }

/**
 * The discovery pack (`tools`, all core). `deps` is a getter because the registry contains this pack
 * and the catalog is built from the registry: it is called at run time, never at creation.
 */
export function createDiscoveryPack(deps: () => DiscoveryDeps): PackDefinition {
  const find = defineTool({
    manifest: FIND_MANIFEST,
    input: FindInput,
    run: (input, ctx) => runFind(deps(), input, ctx),
  })
  const load = defineTool({
    manifest: LOAD_MANIFEST,
    input: LoadInput,
    run: (input, ctx) => runLoad(deps(), input, ctx),
  })
  const run = defineTool({
    manifest: RUN_MANIFEST,
    input: RunInput,
    run: (input, ctx) => runRun(deps(), input, ctx),
  })
  return {
    manifest: DISCOVERY_PACK,
    skill: DISCOVERY_SKILL,
    tools: [find, load, run],
  }
}
