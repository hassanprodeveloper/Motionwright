import type { ToolOutcome } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import type { ToolContext, ToolDefinition } from '../../types'
import {
  BrandApplyInput,
  BrandCreateInput,
  BrandGetInput,
  BrandListInput,
  BrandUpdateInput,
} from './inputs'
import { brandApply, brandCreate, brandGet, brandList, brandUpdate } from './manifest'
import { snapshotKit } from './snapshot'
import { createBrandKitStore, kitText } from './store'

/**
 * All tools use `createBrandKitStore(ctx.dataDir)`. They only set `brandKitId`, so a plain `ctx.updateState`
 * patch is fine (no state read-modify-write; derived arrays would need the function form).
 */
const store = (ctx: ToolContext) => createBrandKitStore(ctx.dataDir)
const unknownKit = (id: string): ToolOutcome => ({
  status: 'error',
  error: `There is no brand kit with id ${id}.`,
  fix: 'Call brand_list to see the kits and their ids.',
})

/** brand_create: save, snapshot as a brand-kit output v1, apply unless `apply: false`. */
export const brandCreateTool: ToolDefinition = defineTool({
  manifest: brandCreate,
  input: BrandCreateInput,
  run: async ({ apply, ...draft }, ctx) => {
    let kit
    try {
      kit = await store(ctx).create(draft, { sourceSessionId: ctx.session.id })
    } catch (e) {
      const error = e instanceof Error ? e.message : String(e)
      return {
        status: 'error',
        error,
        fix: 'Update an existing kit (brand_list, brand_update) or ask the user to delete one.',
      }
    }
    const handle = await snapshotKit(ctx, kit, 'Created')
    if (apply) await ctx.updateState({ brandKitId: kit.id })
    const applied = apply ? ' and applied it to this session' : ''
    return {
      status: 'ok',
      summary: `Saved brand kit "${kit.name}" (id ${kit.id}, v1)${applied}.`,
      handles: [handle],
    }
  },
})

/** brand_update: new kit version plus a new version of this session's brand-kit output (made when missing). */
export const brandUpdateTool: ToolDefinition = defineTool({
  manifest: brandUpdate,
  input: BrandUpdateInput,
  run: async ({ id, patch, note }, ctx) => {
    const kit = await store(ctx).update(id, patch)
    if (!kit) return unknownKit(id)
    const changed = Object.keys(patch).join(', ') || 'nothing'
    const handle = await snapshotKit(ctx, kit, note ?? `Changed ${changed}`)
    return {
      status: 'ok',
      summary: `Updated brand kit "${kit.name}" to v${kit.version} (${changed}).`,
      handles: [handle],
    }
  },
})

/** brand_get: kitText of `id` (unknown → error) or of the session's kit; none → "No brand kit is applied". */
export const brandGetTool: ToolDefinition = defineTool({
  manifest: brandGet,
  input: BrandGetInput,
  run: async ({ id }, ctx) => {
    const wanted = id ?? ctx.session.state.brandKitId
    const kit = wanted ? await store(ctx).get(wanted) : undefined
    if (id && !kit) return unknownKit(id)
    const summary = kit
      ? kitText(kit)
      : 'No brand kit is applied to this session. Use brand_list and brand_apply, or brand_create.'
    return { status: 'ok', summary, handles: [] }
  },
})

/** brand_list: one line per kit "name · id · vN · #hex…", filtered by query (case-insensitive). */
export const brandListTool: ToolDefinition = defineTool({
  manifest: brandList,
  input: BrandListInput,
  run: async ({ query }, ctx) => {
    const q = query?.toLowerCase()
    const kits = (await store(ctx).list()).filter((k) => !q || k.name.toLowerCase().includes(q))
    const lines = kits.map((k) => `- ${k.name} · ${k.id} · v${k.version} · ${k.swatch.join(' ')}`)
    const summary = lines.length
      ? `${lines.length} brand kit${lines.length === 1 ? '' : 's'}:\n${lines.join('\n')}`.slice(
          0,
          2000,
        )
      : q
        ? `No brand kit matches "${query}".`
        : 'No brand kits yet; make one with brand_create.'
    return { status: 'ok', summary, handles: [] }
  },
})

/** brand_apply: unknown id → error; else ctx.updateState({ brandKitId: id ?? undefined }). */
export const brandApplyTool: ToolDefinition = defineTool({
  manifest: brandApply,
  input: BrandApplyInput,
  run: async ({ id }, ctx) => {
    if (id === null) {
      await ctx.updateState({ brandKitId: undefined })
      return { status: 'ok', summary: 'This session no longer uses a brand kit.', handles: [] }
    }
    const kit = await store(ctx).get(id)
    if (!kit) return unknownKit(id)
    await ctx.updateState({ brandKitId: kit.id })
    return {
      status: 'ok',
      summary: `This session now uses the brand kit "${kit.name}" (v${kit.version}).`,
      handles: [],
    }
  },
})
