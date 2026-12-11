import type { PackDefinition } from '../../types'
import type { CreativeHost } from '../../../verify/host'
import { unwiredHost } from '../../../verify/host'
import { imagePackManifest } from './manifest'
import { createImageExportRunner } from './runner'
import { IMAGE_SKILL } from './skill'
import { imageExportTool, imageVerifyTool, imageWriteTool } from './tools'

/** Image-design pack (spec 051). Tools use the `image_` prefix (pack id up to its first hyphen). */
export const createImageDesignPack = (host: CreativeHost): PackDefinition => ({
  manifest: imagePackManifest,
  skill: IMAGE_SKILL,
  tools: [imageWriteTool, imageExportTool, imageVerifyTool(host)],
  runners: [createImageExportRunner(host)],
})

export const pack: PackDefinition = createImageDesignPack(unwiredHost)
