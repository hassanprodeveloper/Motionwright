import type { PackDefinition } from '../../types'
import type { CreativeHost } from '../../../verify/host'
import { unwiredHost } from '../../../verify/host'
import { logoPackManifest } from './manifest'
import { createLogoExportRunner } from './runner'
import { LOGO_SKILL } from './skill'
import { logoCreateTool, logoExportTool, logoRefineTool, logoVerifyTool } from './tools'

/** Logo pack (spec 051). */
export const createLogoPack = (host: CreativeHost): PackDefinition => ({
  manifest: logoPackManifest,
  skill: LOGO_SKILL,
  tools: [logoCreateTool, logoRefineTool, logoExportTool, logoVerifyTool(host)],
  runners: [createLogoExportRunner(host)],
})

export const pack: PackDefinition = createLogoPack(unwiredHost)
