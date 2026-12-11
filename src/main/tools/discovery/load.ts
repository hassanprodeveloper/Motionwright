import { z } from 'zod'
import { DETAIL_MAX } from '@shared/tools/manifest'
import type { ToolOutcome } from '@shared/tools/manifest'
import { MAX_LOADED_TOOLS } from '@shared/tools/platform'
import { truncate } from '../mcp/dispatch'
import type { ToolContext } from '../types'
import type { DiscoveryDeps } from './index'
import type { LoadInput } from './schemas'

type Plan = {
  /** Names to append to `loadedTools`. */
  add: string[]
  /** Core or already loaded: nothing to do, but the pack guide and schema are sent again. */
  present: string[]
  refused: { name: string; reason: string; fix: string }[]
}

async function plan(deps: DiscoveryDeps, names: string[], loaded: string[]): Promise<Plan> {
  const out: Plan = { add: [], present: [], refused: [] }
  for (const name of [...new Set(names)]) {
    const tomb = deps.catalog.tombstone(name)
    const manifest = deps.catalog.get(name)
    if (tomb) {
      const fix = tomb.replacedBy ? `Load ${tomb.replacedBy} instead.` : 'Search with tools_find.'
      out.refused.push({ name, reason: `was removed. ${tomb.note}`, fix })
    } else if (!manifest) {
      out.refused.push({
        name,
        reason: 'is not a tool.',
        fix: 'Search with tools_find for the exact name.',
      })
    } else if (manifest.core || loaded.includes(name)) {
      out.present.push(name)
    } else {
      const a = await deps.catalog.availability(name)
      if (a.state === 'missing') out.refused.push({ name, reason: 'is not ready.', fix: a.fix })
      else if (loaded.length + out.add.length >= MAX_LOADED_TOOLS)
        out.refused.push({
          name,
          reason: `would pass the limit of ${MAX_LOADED_TOOLS} loaded tools.`,
          fix: 'Use the tools already loaded, or start a new session for different work.',
        })
      else out.add.push(name)
    }
  }
  return out
}

/** Pack guides of every pack named, then each tool's input JSON Schema. */
function detailOf(deps: DiscoveryDeps, names: string[]): string {
  const packs = [...new Set(names.flatMap((n) => deps.catalog.get(n)?.pack ?? []))]
  const skills = packs.map((p) => `## Guide: ${p}\n${deps.catalog.skillFor(p) ?? ''}`)
  const schemas = names.flatMap((n) => {
    const tool = deps.registry.tool(n)?.tool
    if (!tool) return []
    const schema = z.toJSONSchema(tool.input, { io: 'input', unrepresentable: 'any' })
    return [`## Input of ${n}\n${JSON.stringify(schema)}`]
  })
  return truncate([...skills, ...schemas].join('\n\n'), DETAIL_MAX)
}

/**
 * `tools_load`. Per name: unknown → refused ("use tools_find"); tombstoned → refused with replacement;
 * not available → refused with the fix; core or already loaded → nothing to do; otherwise loaded.
 * New names are appended (order kept, no duplicates) in ONE `ctx.updateState(state => ({ loadedTools }))`
 * (function form, computed from the fresh state so parallel loads in one turn keep each other's tools);
 * refused past MAX_LOADED_TOOLS. `summary` lists loaded/refused names and says they are listed from the next turn
 * (use tools_run now). `detail` (≤ DETAIL_MAX) holds the skill of every pack named in the call — again
 * when already loaded, to recover after compaction — and each accepted tool's input JSON Schema.
 * `error` only when nothing was accepted and something was refused.
 */
export async function runLoad(
  deps: DiscoveryDeps,
  input: LoadInput,
  ctx: ToolContext,
): Promise<ToolOutcome> {
  const p = await plan(deps, input.names, ctx.session.state.loadedTools)
  const refusals = p.refused.map((r) => `${r.name} ${r.reason} ${r.fix}`)
  if (p.add.length === 0 && p.present.length === 0)
    return {
      status: 'error',
      error: `Nothing was loaded. ${refusals.join(' ')}`,
      fix: p.refused.map((r) => r.fix).join(' '),
    }
  if (p.add.length > 0) {
    const add = p.add
    await ctx.updateState((state) => {
      const room = Math.max(0, MAX_LOADED_TOOLS - state.loadedTools.length)
      const kept = add.filter((n) => !state.loadedTools.includes(n))
      return { loadedTools: [...state.loadedTools, ...kept.slice(0, room)] }
    })
  }
  const lines = [
    p.add.length ? `Loaded: ${p.add.join(', ')}.` : '',
    p.present.length ? `Already available: ${p.present.join(', ')}.` : '',
    refusals.length ? `Not loaded: ${refusals.join(' ')}` : '',
    'Loaded tools are listed from your next turn; call them now with tools_run. Follow the pack guide in the detail.',
  ]
  return {
    status: 'ok',
    summary: lines.filter(Boolean).join(' '),
    handles: [],
    detail: detailOf(deps, [...p.add, ...p.present]),
  }
}
