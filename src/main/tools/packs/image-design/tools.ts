import { defineTool } from '../../types'
import type { ToolDefinition } from '../../types'
import type { CreativeHost } from '../../../verify/host'
import { stub } from '../../../verify/stub'
import { ImageExportInput, ImageVerifyInput, ImageWriteInput } from './inputs'
import { imageExport, imageVerify, imageWrite } from './manifest'

/**
 * image_write: resolve every element first (ctx.elements.get/resolve; unknown → error naming the id, nothing
 * written), then writeWorkFiles(workDir(sessionDir,'image',name), files) + design.json { target, size? },
 * then placeElementFile(assets/<as ?? defaultAssetName(element)>). ok summary: written files, placed assets with
 * pixel sizes, the canvas (custom size or target) and safe area in px.
 */
export const imageWriteTool: ToolDefinition = defineTool({
  manifest: imageWrite,
  input: ImageWriteInput,
  run: async (input, ctx) => stub('image_write', input, ctx),
})

/**
 * image_export: design.json must exist (else error "call image_write first"); format must be in
 * target.formats (else error listing them); outputId, when given, must exist. ctx.enqueue `image.export`
 * { lane still, waitedOn true, label "Exporting <title>", payload.canvas = size ?? target canvas } → queued.
 */
export const imageExportTool: ToolDefinition = defineTool({
  manifest: imageExport,
  input: ImageExportInput,
  run: async (input, ctx) => stub('image_export', input, ctx),
})

/** image_verify: verifyStill({ ctx, outputId, versionId }, DESIGN_TARGETS[meta.target], canvas, host). */
export const imageVerifyTool = (host: CreativeHost): ToolDefinition =>
  defineTool({
    manifest: imageVerify,
    input: ImageVerifyInput,
    run: async (input, ctx) => stub('image_verify', input, ctx, host),
  })
