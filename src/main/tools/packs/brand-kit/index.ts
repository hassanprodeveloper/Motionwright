import type { PackDefinition } from '../../types'
import { brandPackManifest } from './manifest'
import { NO_FONTS } from './ports'
import type { BrandPorts } from './ports'
import { BRAND_SKILL } from './skill'
import {
  brandApplyTool,
  brandCreateTool,
  brandGetTool,
  brandListTool,
  brandUpdateTool,
} from './tools'
import { brandDraftTool } from './tools/draft'
import { brandSuggestFontsTool, brandUseFontTool } from './tools/fonts'
import { brandSuggestPaletteTool, brandTintScaleTool } from './tools/palette'

export type { BrandPorts } from './ports'

/** The brand-kit pack (specs 051, 057), with the font ports the app supplies. Tools use the `brand_` prefix. */
export const createBrandPack = (ports: BrandPorts = NO_FONTS): PackDefinition => ({
  manifest: brandPackManifest,
  skill: BRAND_SKILL,
  tools: [
    brandCreateTool,
    brandUpdateTool,
    brandGetTool,
    brandListTool,
    brandApplyTool,
    brandSuggestPaletteTool,
    brandTintScaleTool,
    brandSuggestFontsTool(ports),
    brandUseFontTool(ports),
    brandDraftTool(ports),
  ],
})

/** The pack without app ports (listings, tests). */
export const pack: PackDefinition = createBrandPack()
