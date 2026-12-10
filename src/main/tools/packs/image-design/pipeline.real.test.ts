import { stat } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { processHost } from '../../../verify/process'
import { REAL, realRunContext, realToolContext } from '../../../verify/testing/real-tools'
import { runTool } from '../../../verify/testing/run-tool'
import { createImageDesignPack } from '.'
import { ImageExportPayload } from './inputs'

const PAGE = `<!doctype html><html><body style="margin:0;background:#fff">
<div style="position:absolute;left:100px;top:100px;width:200px;height:40px;overflow:hidden">
<p style="margin:0;font:700 40px sans-serif;white-space:nowrap">This headline is far too long for its box</p></div></body></html>`

/** Manual smoke: image_write, export and image_verify end to end (see verify/testing/real-tools.ts). */
describe.skipIf(!REAL)('image pack end to end with real programs', () => {
  it(
    'writes, exports and verifies a design with overflowing text',
    { timeout: 180_000 },
    async () => {
      const pack = createImageDesignPack(processHost)
      const t = await realToolContext()
      const written = await runTool(
        pack,
        'image_write',
        { name: 'e2e', target: 'ad-square', files: [{ path: 'index.html', content: PAGE }] },
        t,
      )
      expect(written.status).toBe('ok')
      const queued = await runTool(pack, 'image_export', { name: 'e2e', title: 'E2E' }, t)
      expect(queued.status).toBe('queued')
      const job = t.enqueued[0]!
      const runner = pack.runners!.find((r) => r.kind === job.kind)!
      const ctx = realRunContext(t, { kind: job.kind, lane: 'still', payload: job.payload })
      await runner.run(ImageExportPayload.parse(job.payload), ctx)
      const out = t.outputs.all[0]!
      const verified = await runTool(pack, 'image_verify', { outputId: out.id }, t)
      expect(verified.status).toBe('ok')
      const text = JSON.stringify(verified)
      expect(text).toContain('text-overflow')
      const sheet = /[^"]*contact-sheet\.png/.exec(text)?.[0]
      expect(sheet).toBeTruthy()
      expect((await stat(sheet!)).size).toBeGreaterThan(0)
    },
  )
})
