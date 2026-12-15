import type { Tombstone } from '@shared/tools/manifest'
import { checkAcrossPacks, checkPack, checkReplacements } from './registry-checks'
import { pack as app } from './packs/app'
import { pack as audio } from './packs/audio'
import { pack as brandKit } from './packs/brand-kit'
import { pack as imageDesign } from './packs/image-design'
import { pack as jobs } from './packs/jobs'
import { pack as logo } from './packs/logo'
import { pack as memory } from './packs/memory'
import { pack as motion } from './packs/motion'
import { pack as research } from './packs/research'
import { pack as studio } from './packs/studio'
import { pack as video } from './packs/video'
import type { JobRunner, PackDefinition, ToolDefinition } from './types'

/**
 * The pack registry (spec 048): the validated list of packs every other tool module reads.
 * Pure: it takes the pack list as input, so tests pass fake packs and Phase 1 wires the real ones.
 */

/** Pack folders under `src/main/tools/packs/<id>/`, each exporting `pack: PackDefinition`. */
export const DEFAULT_PACK_IDS = [
  'studio',
  'jobs',
  'video',
  'image-design',
  'logo',
  'brand-kit',
  'audio',
  'research',
  'memory',
  'motion',
  'app',
] as const

export type RegisteredTool = { tool: ToolDefinition; pack: PackDefinition }

export type Registry = {
  /** Packs in registration order (the discovery pack included when passed in). */
  packs: readonly PackDefinition[]
  /** Every live tool, sorted by name. */
  tools: () => RegisteredTool[]
  /** A live tool (deprecated aliases included) by name, or undefined. */
  tool: (name: string) => RegisteredTool | undefined
  pack: (id: string) => PackDefinition | undefined
  tombstones: readonly Tombstone[]
  /** Every pack's job runners, for the job queue (W3). */
  runners: readonly JobRunner[]
}

/** Thrown by `createRegistry` with every problem found, not just the first. */
export class RegistryError extends Error {
  constructor(readonly problems: string[]) {
    super(`Tool registry is invalid:\n- ${problems.join('\n- ')}`)
    this.name = 'RegistryError'
  }
}

/**
 * Checks a pack list and returns one plain sentence per problem (empty when valid):
 * manifests parse; pack ids and tool names are unique; a tool's `manifest.pack` is its pack id and its
 * name starts with `toolPrefix(packId)` (first word of the id); no two packs share a prefix; at most
 * MAX_CORE_TOOLS core tools (discovery tools count); names fit MAX_TOOL_NAME_LENGTH; inputs are Zod
 * objects; skills are 1..SKILL_MAX chars; an async tool's pack has a runner; runner kinds are unique;
 * deprecated and tombstone `replacedBy` name a live, non-deprecated tool; a core tool is not deprecated;
 * tombstones are unique and never share a live tool's name.
 */
export function validatePacks(
  packs: readonly PackDefinition[],
  tombstones: readonly Tombstone[] = [],
): string[] {
  return [
    ...packs.flatMap(checkPack),
    ...checkAcrossPacks(packs),
    ...checkReplacements(packs, tombstones),
  ]
}

/** Validates (throws RegistryError) and indexes the packs. */
export function createRegistry(
  packs: readonly PackDefinition[],
  opts: { tombstones?: readonly Tombstone[] } = {},
): Registry {
  const tombstones = opts.tombstones ?? []
  const problems = validatePacks(packs, tombstones)
  if (problems.length > 0) throw new RegistryError(problems)
  const byName = new Map<string, RegisteredTool>()
  for (const pack of packs)
    for (const tool of pack.tools) byName.set(tool.manifest.name, { tool, pack })
  const sorted = [...byName.values()].sort((a, b) =>
    a.tool.manifest.name.localeCompare(b.tool.manifest.name),
  )
  const byId = new Map(packs.map((p) => [p.manifest.id, p]))
  return {
    packs,
    tools: () => [...sorted],
    tool: (name) => byName.get(name),
    pack: (id) => byId.get(id),
    tombstones,
    runners: packs.flatMap((p) => p.runners ?? []),
  }
}

/** The real packs, in DEFAULT_PACK_IDS order. */
export function loadDefaultPacks(): PackDefinition[] {
  return [studio, jobs, video, imageDesign, logo, brandKit, audio, research, memory, motion, app]
}
