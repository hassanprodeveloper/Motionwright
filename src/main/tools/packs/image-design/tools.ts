import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { DESIGN_TARGETS, DesignTargetId } from '@shared/design-targets'
import type { ToolOutcome } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import type { ToolContext, ToolDefinition } from '../../types'
import type { CreativeHost } from '../../../verify/host'
import { verifyStill } from '../../../verify/run'
import { workDir } from '../../../verify/workspace'
import { DesignMeta, ImageExportInput, ImageVerifyInput, ImageWriteInput } from './inputs'
import type { ImageExportInput as ExportInput } from './inputs'
import { imageExport, imageVerify, imageWrite as writeManifest } from './manifest'
import { IMAGE_EXPORT_KIND } from './runner'
import { imageWrite } from './write'

export const imageWriteTool: ToolDefinition = defineTool({
  manifest: writeManifest,
  input: ImageWriteInput,
  run: imageWrite,
})

const readDesign = async (dir: string): Promise<DesignMeta | undefined> =>
  readFile(join(dir, 'design.json'), 'utf8').then(
    (t) => DesignMeta.parse(JSON.parse(t)),
    () => undefined,
  )

async function queueExport(input: ExportInput, ctx: ToolContext): Promise<ToolOutcome> {
  const design = await readDesign(workDir(ctx.sessionDir, 'image', input.name))
  if (!design) {
    return {
      status: 'error',
      error: `work/image/${input.name} has no design yet.`,
      fix: 'Call image_write with the design files first, then export.',
    }
  }
  const target = DESIGN_TARGETS[design.target]
  const format = input.format ?? target.formats[0]!
  if (!target.formats.includes(format)) {
    return {
      status: 'error',
      error: `${target.label} cannot be exported as ${format}.`,
      fix: `Use one of: ${target.formats.join(', ')}.`,
    }
  }
  if (input.outputId && !(await ctx.outputs.get(ctx.session.id, input.outputId))) {
    return {
      status: 'error',
      error: `There is no output ${input.outputId} in this session.`,
      fix: 'Leave outputId out to make a new output.',
    }
  }
  const canvas = design.size ?? target.canvas
  const payload = {
    sessionId: ctx.session.id,
    name: input.name,
    title: input.title,
    target: design.target,
    canvas,
    format,
    ...(input.outputId ? { outputId: input.outputId } : {}),
  }
  const label = `Exporting ${input.title}`
  const { jobId, position } = await ctx.enqueue({
    sessionId: ctx.session.id,
    lane: 'still',
    kind: IMAGE_EXPORT_KIND,
    payload,
    label,
    waitedOn: true,
  })
  return {
    status: 'queued',
    summary: `${label} as ${format} is queued (position ${position}).`,
    jobId,
    position,
  }
}

export const imageExportTool: ToolDefinition = defineTool({
  manifest: imageExport,
  input: ImageExportInput,
  run: queueExport,
})

/** The design.json next to the version's sources (`work/image/<name>/…`), if any. */
async function designOf(ctx: ToolContext, outputId: string) {
  const out = await ctx.outputs.get(ctx.session.id, outputId)
  const source = out?.versions.find((v) => v.id === out.current)?.source?.[0]
  const parts = source?.split('/') ?? []
  const design =
    parts[0] === 'work' && parts[1] === 'image' && parts[2]
      ? await readDesign(join(ctx.sessionDir, ...parts.slice(0, 3)))
      : undefined
  const fallback = DesignTargetId.safeParse(out?.destination)
  return design ?? { target: fallback.success ? fallback.data : 'poster' }
}

/** image_verify: verifyStill against the design's target, at its custom size when it has one. */
export const imageVerifyTool = (host: CreativeHost): ToolDefinition =>
  defineTool({
    manifest: imageVerify,
    input: ImageVerifyInput,
    run: async (input, ctx) => {
      const design = await designOf(ctx, input.outputId)
      const target = DESIGN_TARGETS[design.target]
      return verifyStill(
        { ctx, outputId: input.outputId, versionId: input.versionId },
        target,
        design.size ?? target.canvas,
        host,
      )
    },
  })
