import type { ToolCard, ToolManifest } from '@shared/tools/manifest'
import { DISCOVERY_PACK_ID, FIND_LIMIT_DEFAULT, FIND_LIMIT_MAX } from '@shared/tools/platform'
import type { Catalog } from '../../harness/ports'
import type { Registry } from '../registry'
import { availabilityOf } from './requirements'
import type { RequirementChecker } from './requirements'
import { createSearchIndex } from './search-index'

/**
 * The tool catalog (spec 048, ADR 0021): a MiniSearch index (MIT) over each live, non-core tool's
 * name words, keywords, summary and examples (boosted in that order), plus tombstones, availability
 * and pack skills. Built once from the registry; read-only afterwards.
 */

export type FindOptions = Parameters<Catalog['find']>[1]

/**
 * The kernel `Catalog` plus `get`. `find` ranks best first; never core tools, discovery tools or
 * tombstones; deprecated tools rank after every non-deprecated hit; unavailable tools are returned with
 * their fix, not hidden; `pack` narrows to one pack (MCP-Zero two-level routing).
 */
export type ToolCatalog = Catalog & {
  /** A live tool's manifest (deprecated included), or undefined. */
  get: (name: string) => ToolManifest | undefined
}

export type CatalogDeps = {
  registry: Registry
  requirements: RequirementChecker
}

const clampLimit = (limit: number | undefined): number =>
  Math.max(1, Math.min(FIND_LIMIT_MAX, Math.floor(limit ?? FIND_LIMIT_DEFAULT)))

export function createCatalog(deps: CatalogDeps): ToolCatalog {
  const { registry, requirements } = deps
  const manifests = registry.tools().map((t) => t.tool.manifest)
  const byName = new Map(manifests.map((m) => [m.name, m]))
  const core = manifests.filter((m) => m.core)
  const searchable = manifests.filter((m) => !m.core && m.pack !== DISCOVERY_PACK_ID)
  const index = createSearchIndex(searchable)
  const tombstones = new Map(registry.tombstones.map((t) => [t.name, t]))
  const packLines = registry.packs
    .filter((p) => p.manifest.id !== DISCOVERY_PACK_ID)
    .map((p) => `${p.manifest.id}: ${p.manifest.summary}`)
    .sort()

  const availability: Catalog['availability'] = async (name) => {
    const found = registry.tool(name)
    if (!found) throw new Error(`Unknown tool "${name}".`)
    return availabilityOf(requirements, [
      ...found.pack.manifest.requires,
      ...found.tool.manifest.requires,
    ])
  }

  const find: Catalog['find'] = async (query, opts) => {
    if (!query.trim()) return []
    const hits = index.search(query, opts.pack).flatMap((n) => byName.get(n) ?? [])
    const ranked = [...hits.filter((m) => !m.deprecated), ...hits.filter((m) => m.deprecated)]
    const top = ranked.slice(0, clampLimit(opts.limit))
    return Promise.all(
      top.map(
        async (m): Promise<ToolCard> => ({
          name: m.name,
          pack: m.pack,
          summary: m.deprecated
            ? `Deprecated, use ${m.deprecated.replacedBy ?? 'another tool'}. ${m.summary}`
            : m.summary,
          availability: await availability(m.name),
          loaded: opts.loaded.includes(m.name),
        }),
      ),
    )
  }

  return {
    manifests: () => [...manifests],
    core: () => [...core],
    get: (name) => byName.get(name),
    find,
    availability,
    tombstone: (name) => tombstones.get(name),
    packLines: () => [...packLines],
    skillFor: (pack) => registry.pack(pack)?.skill,
  }
}
