import { defineRunner } from '../../types'
import type { JobRunner } from '../../types'
import type { CreativeHost } from '../../../verify/host'
import { stub } from '../../../verify/stub'
import { ImageExportPayload } from './inputs'

export const IMAGE_EXPORT_KIND = 'image.export'

/**
 * `image.export` on the still lane. planStill(target) → error thrown as is; browser = requireModule(
 * ctx.modulePath, 'browser') (missing → throw with Setup hint); per page writePageCopy + screenshotArgs
 * (png/jpg at `payload.canvas`) or one pdfArgs run (pdf, plus a PNG preview per page) via host.run;
 * ctx.report({ step: "Page i of n", progress }); a run that writes no file throws. Then ctx.outputs.create
 * (kind pdf for pdf else image, destination = target) when no outputId, else addVersion; files in page
 * order, meta { width, height, source: work files relative to the session folder }.
 * File names: image.<png|jpg> · slide-01.png… · document.pdf then page-01.png… previews.
 */
export const createImageExportRunner = (host: CreativeHost): JobRunner =>
  defineRunner({
    kind: IMAGE_EXPORT_KIND,
    lane: 'still',
    payload: ImageExportPayload,
    run: async (payload, ctx) => stub(IMAGE_EXPORT_KIND, payload, ctx, host),
  })
