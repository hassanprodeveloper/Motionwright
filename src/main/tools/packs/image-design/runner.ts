import { relative } from 'node:path'
import { defineRunner } from '../../types'
import type { JobRunner } from '../../types'
import type { CreativeHost } from '../../../verify/host'
import { exportStill } from './export'
import { ImageExportPayload } from './inputs'

export const IMAGE_EXPORT_KIND = 'image.export'

/**
 * `image.export` on the still lane: Chrome screenshots every page at `payload.canvas` (always PNG; jpg is
 * converted by ffmpeg, pdf is printed plus a PNG preview per page), then a new output (kind pdf for pdf, else
 * image; destination = target) or a version of `outputId`. Files in page order, meta { width, height, source }.
 * File names: image.<png|jpg> · slide-01.png… · document.pdf then page-01.png… previews.
 */
export const createImageExportRunner = (host: CreativeHost): JobRunner =>
  defineRunner({
    kind: IMAGE_EXPORT_KIND,
    lane: 'still',
    payload: ImageExportPayload,
    run: async (p, ctx) => {
      const { files, sources } = await exportStill(host, p, ctx)
      const source = sources.map((s) => relative(ctx.sessionDir, s).split('\\').join('/'))
      const meta = { ...p.canvas, note: `Exported as ${p.format}`, source }
      const output = p.outputId
        ? await ctx.outputs.addVersion(
            { sessionId: p.sessionId, outputId: p.outputId },
            files,
            meta,
          )
        : await ctx.outputs.create({
            sessionId: p.sessionId,
            kind: p.format === 'pdf' ? 'pdf' : 'image',
            title: p.title,
            destination: p.target,
            files,
            meta,
          })
      return {
        summary: `Exported "${p.title}" as ${p.format} (${files.length} file${files.length === 1 ? '' : 's'}, ${output.current}). Check it with image_verify.`,
        handles: [{ outputId: output.id, versionId: output.current }],
      }
    },
  })
