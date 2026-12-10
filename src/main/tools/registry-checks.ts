import { z } from 'zod'
import { MAX_CORE_TOOLS, PackManifest, ToolManifest } from '@shared/tools/manifest'
import type { Tombstone } from '@shared/tools/manifest'
import { MAX_TOOL_NAME_LENGTH, SKILL_MAX, toolPrefix } from '@shared/tools/platform'
import type { PackDefinition, ToolDefinition } from './types'

/** The checks behind `validatePacks` (spec 048 AC-2..7). Each returns plain sentences, empty when fine. */

const issues = (e: z.ZodError): string =>
  e.issues.map((i) => `${i.path.join('.') || 'value'}: ${i.message}`).join('; ')

/** Values that appear more than once, each named once. */
export const dupes = (values: readonly string[]): string[] => {
  const seen = new Set<string>()
  const twice = new Set<string>()
  for (const v of values) (seen.has(v) ? twice : seen).add(v)
  return [...twice]
}

export function checkPack(pack: PackDefinition): string[] {
  const id = pack.manifest.id
  const out: string[] = []
  const parsed = PackManifest.safeParse(pack.manifest)
  if (!parsed.success) out.push(`Pack "${id}" has an invalid manifest (${issues(parsed.error)}).`)
  if (pack.skill.trim().length === 0) out.push(`Pack "${id}" has an empty skill.`)
  if (pack.skill.length > SKILL_MAX)
    out.push(`Pack "${id}" skill is longer than ${SKILL_MAX} characters.`)
  if (pack.tools.some((t) => t.manifest.async) && (pack.runners ?? []).length === 0)
    out.push(`Pack "${id}" has an async tool but no job runner.`)
  for (const tool of pack.tools) out.push(...checkTool(tool, id))
  return out
}

function checkTool(tool: ToolDefinition, packId: string): string[] {
  const { name } = tool.manifest
  const out: string[] = []
  const parsed = ToolManifest.safeParse(tool.manifest)
  if (!parsed.success) out.push(`Tool "${name}" has an invalid manifest (${issues(parsed.error)}).`)
  if (tool.manifest.pack !== packId)
    out.push(`Tool "${name}" says pack "${tool.manifest.pack}" but sits in pack "${packId}".`)
  if (!name.startsWith(toolPrefix(packId)))
    out.push(`Tool "${name}" must start with its pack prefix "${toolPrefix(packId)}".`)
  if (name.length > MAX_TOOL_NAME_LENGTH)
    out.push(`Tool "${name}" is longer than ${MAX_TOOL_NAME_LENGTH} characters.`)
  if (!(tool.input instanceof z.ZodObject))
    out.push(`Tool "${name}" input must be a Zod object schema.`)
  if (tool.manifest.core && tool.manifest.deprecated)
    out.push(`Core tool "${name}" cannot be deprecated.`)
  return out
}

export function checkAcrossPacks(packs: readonly PackDefinition[]): string[] {
  const out: string[] = []
  const ids = packs.map((p) => p.manifest.id)
  for (const id of dupes(ids)) out.push(`Pack id "${id}" is used more than once.`)
  const prefixes = [...new Set(ids)].map(toolPrefix)
  for (const p of dupes(prefixes)) out.push(`Two packs share the tool prefix "${p}".`)
  const tools = packs.flatMap((p) => p.tools)
  for (const n of dupes(tools.map((t) => t.manifest.name)))
    out.push(`Tool name "${n}" is used more than once.`)
  const core = tools.filter((t) => t.manifest.core).length
  if (core > MAX_CORE_TOOLS)
    out.push(`${core} core tools; at most ${MAX_CORE_TOOLS} are allowed.`)
  const kinds = packs.flatMap((p) => (p.runners ?? []).map((r) => r.kind))
  for (const k of dupes(kinds)) out.push(`Job runner kind "${k}" is used more than once.`)
  return out
}

export function checkReplacements(
  packs: readonly PackDefinition[],
  tombstones: readonly Tombstone[],
): string[] {
  const live = new Map(packs.flatMap((p) => p.tools.map((t) => [t.manifest.name, t] as const)))
  const target = (name: string): boolean => {
    const t = live.get(name)
    return t !== undefined && !t.manifest.deprecated
  }
  const out: string[] = []
  for (const t of live.values()) {
    const by = t.manifest.deprecated?.replacedBy
    if (by && !target(by))
      out.push(`Deprecated tool "${t.manifest.name}" points to "${by}", which is not a live tool.`)
  }
  for (const n of dupes(tombstones.map((t) => t.name)))
    out.push(`Tombstone "${n}" is listed more than once.`)
  for (const t of tombstones) {
    if (live.has(t.name)) out.push(`Tombstone "${t.name}" has the name of a live tool.`)
    if (t.replacedBy && !target(t.replacedBy))
      out.push(`Tombstone "${t.name}" points to "${t.replacedBy}", which is not a live tool.`)
  }
  return out
}
