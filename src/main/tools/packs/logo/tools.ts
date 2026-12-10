import { basename } from 'node:path'
import type { ToolOutcome } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import type { ToolContext, ToolDefinition } from '../../types'
import type { CreativeHost } from '../../../verify/host'
import { verifyLogo } from '../../../verify/run'
import { LogoCreateInput, LogoExportInput, LogoRefineInput, LogoVerifyInput } from './inputs'
import type { LogoExportInput as ExportInput } from './inputs'
import {
  logoCreate as createManifest,
  logoExport,
  logoRefine as refineManifest,
  logoVerify,
} from './manifest'
import { LOGO_EXPORT_KIND } from './runner'
import { logoCreate, logoRefine } from './write'

export const logoCreateTool: ToolDefinition = defineTool({
  manifest: createManifest,
  input: LogoCreateInput,
  run: logoCreate,
})

export const logoRefineTool: ToolDefinition = defineTool({
  manifest: refineManifest,
  input: LogoRefineInput,
  run: logoRefine,
})

const refused = (error: string, fix: string): ToolOutcome => ({ status: 'error', error, fix })

/** logo_export: a refined logo version (holds logo.svg) is queued as `logo.export` with the version resolved now. */
async function queueExport(input: ExportInput, ctx: ToolContext): Promise<ToolOutcome> {
  const out = await ctx.outputs.get(ctx.session.id, input.outputId)
  if (!out || out.kind !== 'logo') {
    return refused(
      `${input.outputId} is not a logo output of this session.`,
      'Pass the outputId of a logo made with logo_refine.',
    )
  }
  const versionId = input.versionId ?? out.current
  const version = out.versions.find((v) => v.id === versionId)
  if (!version)
    return refused(
      `The logo has no version ${versionId}.`,
      'Leave versionId out to export the current version.',
    )
  if (!version.files.some((f) => basename(f) === 'logo.svg')) {
    return refused(
      'This version is a set of concepts, not one logo.',
      'Pick a concept with the user and use logo_refine on it first, then export.',
    )
  }
  const payload = {
    sessionId: ctx.session.id,
    outputId: out.id,
    versionId,
    sizes: input.sizes,
    background: input.background,
  }
  const label = `Exporting ${out.title}`
  const { jobId, position } = await ctx.enqueue({
    sessionId: ctx.session.id,
    lane: 'still',
    kind: LOGO_EXPORT_KIND,
    payload,
    label,
    waitedOn: true,
  })
  return {
    status: 'queued',
    summary: `${label} at ${input.sizes.join(', ')} px is queued (position ${position}).`,
    jobId,
    position,
  }
}

export const logoExportTool: ToolDefinition = defineTool({
  manifest: logoExport,
  input: LogoExportInput,
  run: queueExport,
})

/** logo_verify: verifyLogo({ ctx, outputId, versionId }, host). */
export const logoVerifyTool = (host: CreativeHost): ToolDefinition =>
  defineTool({
    manifest: logoVerify,
    input: LogoVerifyInput,
    run: (input, ctx) =>
      verifyLogo({ ctx, outputId: input.outputId, versionId: input.versionId }, host),
  })
