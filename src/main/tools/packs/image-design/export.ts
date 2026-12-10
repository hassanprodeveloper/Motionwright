import { mkdir, mkdtemp, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DESIGN_TARGETS } from '@shared/design-targets'
import type { JobRunContext } from '../../types'
import type { CreativeHost } from '../../../verify/host'
import { requireModule } from '../../../verify/modules'
import { workDir } from '../../../verify/workspace'
import { jpegArgs, pdfArgs, screenshotArgs } from './chrome-args'
import type { ImageExportPayload } from './inputs'
import { writePageCopy } from './page-copy'
import { previewHead, printHead } from './pdf-prepare'
import { planStill } from './still-plan'

const two = (n: number): string => String(n).padStart(2, '0')

async function need(ctx: JobRunContext, id: 'browser' | 'ffmpeg'): Promise<string> {
  const found = await requireModule(ctx.modulePath, id)
  if (!found.ok) throw new Error(found.error)
  return found.path
}

async function wrote(file: string): Promise<void> {
  if (!(await stat(file).catch(() => undefined))?.size) {
    throw new Error(`The export finished but wrote no file for ${file.split(/[\\/]/).at(-1)}.`)
  }
}

/** Every exported file in page order, plus the plan's sources (absolute). Throws agent-readable errors. */
export async function exportStill(
  host: CreativeHost,
  p: ImageExportPayload,
  ctx: JobRunContext,
): Promise<{ files: string[]; sources: string[] }> {
  const target = DESIGN_TARGETS[p.target]
  const root = workDir(ctx.sessionDir, 'image', p.name)
  const plan = await planStill(target, root)
  if (!plan.ok) throw new Error(plan.error)
  const browser = await need(ctx, 'browser')
  const ffmpeg = p.format === 'jpg' ? await need(ctx, 'ffmpeg') : undefined
  const outDir = join(root, 'exports')
  await rm(outDir, { recursive: true, force: true })
  await mkdir(outDir, { recursive: true })
  const tmp = await mkdtemp(join(tmpdir(), 'mw-export-'))
  const profileDir = join(tmp, 'profile')
  const run = async (args: string[], file: string, out: string): Promise<void> => {
    const r = await host.run({ file, args }, { signal: ctx.signal })
    if (r.code !== 0)
      throw new Error(`The export stopped (code ${r.code}): ${r.stderr.trim().slice(-400)}`)
    await wrote(out)
  }
  const copy = async (source: string, name: string, headExtra = ''): Promise<string> => {
    const c = await writePageCopy({ source, workRoot: root, tmpDir: tmp, name, headExtra })
    if (!c.ok) throw new Error(c.error)
    return c.file
  }
  try {
    const files: string[] = []
    const pdf = p.format === 'pdf'
    if (pdf) {
      const out = join(outDir, 'document.pdf')
      await run(
        pdfArgs({
          page: await copy(plan.sources[0]!, 'print.html', printHead(p.canvas)),
          out,
          profileDir,
        }),
        browser,
        out,
      )
      files.push(out)
    }
    for (let i = 0; i < plan.pages; i++) {
      const name = pdf
        ? `page-${two(i + 1)}`
        : plan.pages > 1 || target.layout === 'slides'
          ? `slide-${two(i + 1)}`
          : 'image'
      const page = await copy(
        plan.sources[pdf ? 0 : i]!,
        `${i}.html`,
        pdf ? previewHead(p.canvas, i) : '',
      )
      const png = join(outDir, `${name}.png`)
      await run(screenshotArgs({ page, out: png, profileDir, canvas: p.canvas }), browser, png)
      if (ffmpeg) {
        const jpg = join(outDir, `${name}.jpg`)
        await run(jpegArgs(png, jpg), ffmpeg, jpg)
        await rm(png, { force: true })
        files.push(jpg)
      } else files.push(png)
      ctx.report({ step: `Page ${i + 1} of ${plan.pages}`, progress: (i + 1) / plan.pages })
    }
    return { files, sources: plan.sources }
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
}
