import { defineTool } from '../../types'
import type { ToolDefinition } from '../../types'
import { stub } from '../../../verify/stub'
import {
  BrandApplyInput,
  BrandCreateInput,
  BrandGetInput,
  BrandListInput,
  BrandUpdateInput,
} from './inputs'
import { brandApply, brandCreate, brandGet, brandList, brandUpdate } from './manifest'

/**
 * All tools use `createBrandKitStore(ctx.dataDir)`. They only set `brandKitId`, so a plain `ctx.updateState`
 * patch is fine (no state read-modify-write; derived arrays would need the function form).
 */

/**
 * brand_create: store.create(draft, { sourceSessionId }) → write `work/brand/<id>/kit.json` → ctx.outputs.create
 * (kind brand-kit, title = kit name, files [kit.json], meta.source) → if apply, ctx.updateState({ brandKitId })
 * → ok with handle. Store limit → error with fix.
 */
export const brandCreateTool: ToolDefinition = defineTool({
  manifest: brandCreate,
  input: BrandCreateInput,
  run: async (input, ctx) => stub('brand_create', input, ctx),
})

/**
 * brand_update: store.update → unknown id: error "call brand_list"; else kit.json as a new version (note) of this
 * session's brand-kit output for the kit (found by meta.source `work/brand/<id>/kit.json`); when this session has
 * none, create one (kind brand-kit, v1) here.
 */
export const brandUpdateTool: ToolDefinition = defineTool({
  manifest: brandUpdate,
  input: BrandUpdateInput,
  run: async (input, ctx) => stub('brand_update', input, ctx),
})

/** brand_get: kitText of `id` (unknown → error with fix) or of the session's kit; none → ok "No brand kit is applied". */
export const brandGetTool: ToolDefinition = defineTool({
  manifest: brandGet,
  input: BrandGetInput,
  run: async (input, ctx) => stub('brand_get', input, ctx),
})

/** brand_list: one line per kit "name · id · vN · #hex…", filtered by query (case-insensitive). */
export const brandListTool: ToolDefinition = defineTool({
  manifest: brandList,
  input: BrandListInput,
  run: async (input, ctx) => stub('brand_list', input, ctx),
})

/** brand_apply: unknown id → error; else ctx.updateState({ brandKitId: id ?? undefined }). */
export const brandApplyTool: ToolDefinition = defineTool({
  manifest: brandApply,
  input: BrandApplyInput,
  run: async (input, ctx) => stub('brand_apply', input, ctx),
})
