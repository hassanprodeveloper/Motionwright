import type { Tombstone } from '@shared/tools/manifest'
import { notImplemented } from '../harness/not-implemented'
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
  void packs
  void tombstones
  return notImplemented('validatePacks')
}

/** Validates (throws RegistryError) and indexes the packs. */
export function createRegistry(
  packs: readonly PackDefinition[],
  opts: { tombstones?: readonly Tombstone[] } = {},
): Registry {
  void packs
  void opts
  return notImplemented('createRegistry')
}

/**
 * The real packs, in DEFAULT_PACK_IDS order. Phase 1 replaces the body with static imports of
 * `./packs/<id>` (the folders do not exist during the contract phase).
 */
export function loadDefaultPacks(): PackDefinition[] {
  return notImplemented('loadDefaultPacks')
}
