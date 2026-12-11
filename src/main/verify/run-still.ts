import { relative } from 'node:path'
import type { DesignTarget, Size } from '@shared/design-targets'
import type { ToolOutcome } from '@shared/tools/manifest'
import type { VerifyFinding } from '@shared/verify'
import { previewHead } from '../tools/packs/image-design/pdf-prepare'
import { countPages } from '../tools/packs/image-design/still-plan'
import { readFile } from 'node:fs/promises'
import { checkBrand } from './checks/brand'
import { checkContrast, checkSmallText } from './checks/legibility'
import { checkOverflow } from './checks/overflow'
import { checkSafeArea } from './checks/safe-area'
import { makeContactSheet } from './contact-sheet'
import type { CreativeHost } from './host'
import { measureLayout } from './measure'
import { requireModule } from './modules'
import { brandSources, prepare, runPass, versionFiles, workRootOf } from './run-common'
import type { VerifyRequest } from './run-common'
import { sessionKit } from './session-kit'

/** Pages to measure: one per source, or one shifted copy per `<section class="page">` for PDF posts. */
async function pagesOf(target: DesignTarget, sources: string[], canvas: Size) {
  if (target.layout !== 'pages') return { pages: sources, heads: undefined }
  const count = Math.max(1, countPages(await readFile(sources[0]!, 'utf8').catch(() => '')))
  const heads = Array.from({ length: count }, (_, i) => previewHead(canvas, i))
  return { pages: heads.map(() => sources[0]!), heads }
}

/**
 * Still (image_verify): measure the source pages in Chrome; overflow, safe area, contrast, small text, and
 * the brand check when the session kit exists; contact sheet of the version's images. `canvas` overrides
 * the target's for custom sizes.
 */
export async function verifyStill(
  req: VerifyRequest,
  target: DesignTarget,
  canvas: Size,
  host: CreativeHost,
): Promise<ToolOutcome> {
  const prepared = await prepare(req)
  if (!prepared.ok) return prepared.outcome
  const { p } = prepared
  const browser = await requireModule(req.ctx.modulePath, 'browser')
  if (!browser.ok)
    return {
      status: 'error',
      error: browser.error,
      fix: 'Ask the user to install Chrome in Setup, then verify again.',
    }
  const { ctx } = req
  return runPass(req, p, async (sheet) => {
    const workRoot = workRootOf(
      ctx.sessionDir,
      relative(ctx.sessionDir, p.sources[0]!).split('\\').join('/'),
    )
    const { pages, heads } = await pagesOf(target, p.sources, canvas)
    const layout = await measureLayout(host, {
      browser: browser.path,
      pages,
      canvas,
      workRoot,
      signal: ctx.signal,
      ...(heads ? { heads } : {}),
    })
    const kit = await sessionKit(ctx)
    const findings: VerifyFinding[] = [
      ...checkOverflow(layout),
      ...checkSafeArea(layout, target),
      ...checkContrast(layout),
      ...checkSmallText(layout),
      ...(kit ? checkBrand(await brandSources(p.sources, workRoot), kit) : []),
    ]
    const images = versionFiles(ctx, p, /\.(png|jpe?g)$/i)
    const cells = images.map((src, i) => ({
      src,
      label: images.length > 1 ? `Page ${i + 1}` : `${canvas.width}x${canvas.height}`,
      ...canvas,
    }))
    if (!cells.length) return { findings }
    const columns = Math.min(4, cells.length)
    const contactSheet = await makeContactSheet(host, {
      browser: browser.path,
      cells,
      columns,
      out: sheet,
      signal: ctx.signal,
    })
    return { findings, contactSheet }
  })
}
