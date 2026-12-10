import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { defineRunner } from '../../types'
import type { JobRunner } from '../../types'
import type { CreativeHost } from '../../../verify/host'
import { requireModule } from '../../../verify/modules'
import { OFFLINE_CSP, screenshotArgs } from '../image-design/chrome-args'
import { LogoExportPayload } from './inputs'

export const LOGO_EXPORT_KIND = 'logo.export'
const TRANSPARENT = '--default-background-color=00000000'

/** The static page that shows one SVG at exactly `size` px square on the background (no scripts). */
export function logoPageHtml(svg: string, size: number, background: string): string {
  const inline = svg.replace(/^\s*<\?xml[^>]*>\s*/i, '')
  const style = `html,body{margin:0;padding:0;width:${size}px;height:${size}px;overflow:hidden;background:${background}}svg{display:block;width:${size}px;height:${size}px}`
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${OFFLINE_CSP}"><style>${style}</style></head><body>${inline}</body></html>`
}

/**
 * `logo.export` on the still lane: one Chrome screenshot of logo.svg per size (ascending; transparent uses
 * `--default-background-color=00000000`), reported as "Size i of n". Adds a version: logo.svg first, then
 * logo-<size>.png ascending. A missing browser or a size that writes no file throws.
 */
export const createLogoExportRunner = (host: CreativeHost): JobRunner =>
  defineRunner({
    kind: LOGO_EXPORT_KIND,
    lane: 'still',
    payload: LogoExportPayload,
    run: async (p, ctx) => {
      const out = await ctx.outputs.get(p.sessionId, p.outputId)
      const version = out?.versions.find((v) => v.id === p.versionId)
      const rel = version?.files.find((f) => basename(f) === 'logo.svg')
      if (!out || !version || !rel)
        throw new Error('The logo version to export is gone or has no logo.svg.')
      const browser = await requireModule(ctx.modulePath, 'browser')
      if (!browser.ok) throw new Error(browser.error)
      const svgFile = ctx.outputs.absolutePath(p.sessionId, p.outputId, rel)
      const svg = await readFile(svgFile, 'utf8')
      const sizes = [...p.sizes].sort((a, b) => a - b)
      const tmp = await mkdtemp(join(tmpdir(), 'mw-logo-'))
      try {
        const pngs: string[] = []
        for (const [i, size] of sizes.entries()) {
          const page = join(tmp, `${size}.html`)
          const background = p.background === 'transparent' ? 'transparent' : p.background
          await writeFile(page, logoPageHtml(svg, size, background))
          const png = join(tmp, `logo-${size}.png`)
          const args = screenshotArgs({
            page,
            out: png,
            profileDir: join(tmp, 'profile'),
            canvas: { width: size, height: size },
          })
          if (p.background === 'transparent') args.splice(args.length - 1, 0, TRANSPARENT)
          const r = await host.run({ file: browser.path, args }, { signal: ctx.signal })
          if (r.code !== 0 || !(await stat(png).catch(() => undefined))?.size) {
            throw new Error(`Chrome wrote no PNG for ${size} px: ${r.stderr.trim().slice(-300)}`)
          }
          pngs.push(png)
          ctx.report({ step: `Size ${i + 1} of ${sizes.length}`, progress: (i + 1) / sizes.length })
        }
        const meta = {
          note: `export ${sizes.join(', ')} px`,
          ...(version.source ? { source: version.source } : {}),
        }
        const next = await ctx.outputs.addVersion(
          { sessionId: p.sessionId, outputId: p.outputId },
          [svgFile, ...pngs],
          meta,
        )
        return {
          summary: `Exported "${out.title}" as SVG and PNG at ${sizes.join(', ')} px (${next.current}).`,
          handles: [{ outputId: next.id, versionId: next.current }],
        }
      } finally {
        await rm(tmp, { recursive: true, force: true })
      }
    },
  })
