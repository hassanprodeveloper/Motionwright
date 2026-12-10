import { defineTool } from '../../types'
import type { ToolDefinition } from '../../types'
import type { CreativeHost } from '../../../verify/host'
import { stub } from '../../../verify/stub'
import { LogoCreateInput, LogoExportInput, LogoRefineInput, LogoVerifyInput } from './inputs'
import { logoCreate, logoExport, logoRefine, logoVerify } from './manifest'

/**
 * logo_create: checkSvg each concept; any `svg-unsafe` error refuses the whole call (nothing written).
 * Else write concepts/01.svg.. (writeWorkFiles, extensions ['.svg']) and ctx.outputs.create (kind logo,
 * title "<brandName> logo concepts", files in order, meta.source); summary lists per-concept findings.
 */
export const logoCreateTool: ToolDefinition = defineTool({
  manifest: logoCreate,
  input: LogoCreateInput,
  run: async (input, ctx) => stub('logo_create', input, ctx),
})

/**
 * logo_refine: checkSvg (unsafe → error) + checkBrand when the session kit exists in `<dataDir>/kits/`;
 * write logo.svg; ctx.outputs.create (kind logo, title) or addVersion(outputId) with note and source.
 */
export const logoRefineTool: ToolDefinition = defineTool({
  manifest: logoRefine,
  input: LogoRefineInput,
  run: async (input, ctx) => stub('logo_refine', input, ctx),
})

/**
 * logo_export: output must exist, be kind logo and its version hold logo.svg (concept sets: error "use
 * logo_refine on one concept first"). ctx.enqueue `logo.export` { lane still, waitedOn true, label
 * "Exporting <title>", versionId resolved now }.
 */
export const logoExportTool: ToolDefinition = defineTool({
  manifest: logoExport,
  input: LogoExportInput,
  run: async (input, ctx) => stub('logo_export', input, ctx),
})

/** logo_verify: verifyLogo({ ctx, outputId, versionId }, host). */
export const logoVerifyTool = (host: CreativeHost): ToolDefinition =>
  defineTool({
    manifest: logoVerify,
    input: LogoVerifyInput,
    run: async (input, ctx) => stub('logo_verify', input, ctx, host),
  })
