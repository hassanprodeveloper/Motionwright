import type { Availability, Requirement } from '@shared/tools/manifest'
import { DISCOVERY_PACK_ID } from '@shared/tools/platform'
import type { PackStatus, ToolStatus } from '@shared/tools/pack-status'
import type { Registry } from '../registry'
import type { ToolCatalog } from './index'

/** One availability for a pack: ready when every tool is; else every missing requirement once, fixes joined. */
function combine(tools: readonly ToolStatus[]): Availability {
  const missing = new Map<string, Requirement>()
  const fixes: string[] = []
  for (const t of tools) {
    if (t.availability.state === 'ready') continue
    for (const req of t.availability.missing) missing.set(`${req.kind}:${req.id}`, req)
    for (const fix of t.availability.fix.split(/(?<=\.)\s+/))
      if (fix && !fixes.includes(fix)) fixes.push(fix)
  }
  return missing.size === 0
    ? { state: 'ready' }
    : { state: 'missing', missing: [...missing.values()], fix: fixes.join(' ') }
}

/**
 * Answer of `tools:list`: every pack except the discovery pack, sorted by id, each tool sorted by name
 * with its availability; the pack is `ready` only when all its tools are.
 */
export async function listPackStatus(
  registry: Registry,
  catalog: ToolCatalog,
): Promise<PackStatus[]> {
  const packs = registry.packs
    .filter((p) => p.manifest.id !== DISCOVERY_PACK_ID)
    .sort((a, b) => a.manifest.id.localeCompare(b.manifest.id))
  return Promise.all(
    packs.map(async (p): Promise<PackStatus> => {
      const sorted = [...p.tools].sort((a, b) => a.manifest.name.localeCompare(b.manifest.name))
      const tools = await Promise.all(
        sorted.map(
          async ({ manifest: m }): Promise<ToolStatus> => ({
            name: m.name,
            label: m.label,
            summary: m.summary,
            core: m.core,
            deprecated: m.deprecated !== undefined,
            availability: await catalog.availability(m.name),
          }),
        ),
      )
      const { id, title, summary, tier, version } = p.manifest
      return { id, title, summary, tier, version, availability: combine(tools), tools }
    }),
  )
}
