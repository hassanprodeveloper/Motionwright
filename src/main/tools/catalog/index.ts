import type { ToolManifest } from '@shared/tools/manifest'
import { notImplemented } from '../../harness/not-implemented'
import type { Catalog } from '../../harness/ports'
import type { Registry } from '../registry'
import type { RequirementChecker } from './requirements'

/**
 * The tool catalog (spec 048, ADR 0021): a MiniSearch index (MIT, added in Phase 1) over each live,
 * non-core tool's name words, keywords, summary and examples (boosted in that order), plus tombstones,
 * availability and pack skills. Built once from the registry; read-only afterwards.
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

export function createCatalog(deps: CatalogDeps): ToolCatalog {
  void deps
  return notImplemented('createCatalog')
}
