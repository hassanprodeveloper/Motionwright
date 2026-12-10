import type { PackDefinition } from '../../types'
import { brandPackManifest } from './manifest'
import { BRAND_SKILL } from './skill'
import {
  brandApplyTool,
  brandCreateTool,
  brandGetTool,
  brandListTool,
  brandUpdateTool,
} from './tools'

/** Brand-kit pack (spec 051). Tools use the `brand_` prefix (pack id up to its first hyphen). */
export const pack: PackDefinition = {
  manifest: brandPackManifest,
  skill: BRAND_SKILL,
  tools: [brandCreateTool, brandUpdateTool, brandGetTool, brandListTool, brandApplyTool],
}
