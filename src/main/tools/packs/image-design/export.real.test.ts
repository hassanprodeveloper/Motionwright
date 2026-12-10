import { readFile, stat } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { processHost } from '../../../verify/process'
import {
  REAL,
  pngSize,
  realRunContext,
  realToolContext,
  writeAt,
} from '../../../verify/testing/real-tools'
import { workDir } from '../../../verify/workspace'
import { createImageExportRunner } from './runner'

const HTML = `<!doctype html><html><body style="margin:0;background:#c2410c"><h1 style="color:#fff;font:700 80px sans-serif">Hello</h1></body></html>`

async function exportAs(format: 'png' | 'jpg' | 'pdf', target: 'ad-square' | 'linkedin-document') {
  const t = await realToolContext()
  const root = workDir(t.sessionDir, 'image', 'smoke')
  await writeAt(
    root,
    'index.html',
    target === 'linkedin-document'
      ? `<!doctype html><html><body style="margin:0"><section class="page" style="width:1080px;height:1350px;background:#123">One</section></body></html>`
      : HTML,
  )
  const canvas =
    target === 'ad-square' ? { width: 1080, height: 1080 } : { width: 1080, height: 1350 }
  const payload = { sessionId: t.session.id, name: 'smoke', title: 'Smoke', target, canvas, format }
  const ctx = realRunContext(t, { kind: 'image.export', lane: 'still', payload })
  const runner = createImageExportRunner(processHost)
  const res = await runner.run(payload, ctx)
  return { t, res, files: t.outputs.added[0]!.files }
}

/** Manual smoke: MW_REAL_TOOLS=1 MW_REAL_CHROME=... MW_REAL_FFMPEG=... (see verify/testing/real-tools.ts). */
describe.skipIf(!REAL)('image.export with real Chrome and ffmpeg', () => {
  it('exports a PNG at the canvas size', { timeout: 120_000 }, async () => {
    const { files } = await exportAs('png', 'ad-square')
    expect(files).toHaveLength(1)
    expect(files[0]).toMatch(/image\.png$/)
    expect(pngSize(await readFile(files[0]!))).toEqual({ width: 1080, height: 1080 })
  })

  it('exports a JPEG through ffmpeg', { timeout: 120_000 }, async () => {
    const { files } = await exportAs('jpg', 'ad-square')
    expect(files).toHaveLength(1)
    const bytes = await readFile(files[0]!)
    expect([...bytes.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff])
  })

  it('exports a PDF plus a PNG preview per page', { timeout: 120_000 }, async () => {
    const { files } = await exportAs('pdf', 'linkedin-document')
    expect(files[0]).toMatch(/document\.pdf$/)
    expect((await readFile(files[0]!)).subarray(0, 4).toString()).toBe('%PDF')
    expect(files[1]).toMatch(/page-01\.png$/)
    expect((await stat(files[1]!)).size).toBeGreaterThan(0)
  })
})
