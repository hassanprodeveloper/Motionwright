import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { describe, expect, it } from 'vitest'
import { processHost } from '../../../verify/process'
import {
  REAL,
  pngSize,
  realFfmpeg,
  realRunContext,
  realToolContext,
  writeAt,
} from '../../../verify/testing/real-tools'
import { createLogoExportRunner } from './runner'

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#c2410c"/></svg>`

/** Manual smoke: MW_REAL_TOOLS=1 MW_REAL_CHROME=... (see verify/testing/real-tools.ts). */
describe.skipIf(!REAL)('logo.export with real Chrome', () => {
  it('renders the SVG to PNGs at each size, transparent', { timeout: 120_000 }, async () => {
    const t = await realToolContext()
    const svg = await writeAt(t.sessionDir, 'src/logo.svg', SVG)
    const out = await t.outputs.create({
      sessionId: t.session.id,
      kind: 'image',
      title: 'Logo',
      files: [svg],
    })
    const payload = {
      sessionId: t.session.id,
      outputId: out.id,
      versionId: 'v1',
      sizes: [64, 256],
      background: 'transparent' as const,
    }
    const ctx = realRunContext(t, { kind: 'logo.export', lane: 'still', payload })
    await createLogoExportRunner(processHost).run(payload, ctx)
    const files = (await t.outputs.get(t.session.id, out.id))!.versions.at(-1)!.files
    expect(files.map((f) => basename(f))).toEqual(['logo.svg', 'logo-64.png', 'logo-256.png'])
    const [, p64, p256] = files.map((f) => t.outputs.absolutePath(t.session.id, out.id, f))
    expect(pngSize(await readFile(p64!))).toEqual({ width: 64, height: 64 })
    expect(pngSize(await readFile(p256!))).toEqual({ width: 256, height: 256 })
    // The top-left pixel (outside the circle) is fully transparent.
    const raw = execFileSync(
      realFfmpeg(),
      ['-v', 'error', '-i', p256!, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'],
      { maxBuffer: 1 << 24 },
    )
    expect(raw[3]).toBe(0)
  })
})
