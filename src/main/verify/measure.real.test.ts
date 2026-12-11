import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checkOverflow } from './checks/overflow'
import { measureLayout } from './measure'
import { processHost } from './process'
import { REAL, realChrome, realToolContext, writeAt } from './testing/real-tools'

const PAGE = `<!doctype html><html><body style="margin:0;background:#fff">
<div id="card" style="position:absolute;left:100px;top:100px;width:200px;height:40px;overflow:hidden">
<p id="long" style="margin:0;font:700 40px sans-serif;white-space:nowrap">This headline is far too long for its box</p></div>
<h1 id="ok" style="position:absolute;left:100px;top:300px;margin:0;font:32px sans-serif">Fits</h1>
</body></html>`

/** Manual smoke: MW_REAL_TOOLS=1 MW_REAL_CHROME=... (see verify/testing/real-tools.ts). */
describe.skipIf(!REAL)('layout measurement in real Chrome', () => {
  it(
    'finds the overflowing text and leaves the fitting one alone',
    { timeout: 120_000 },
    async () => {
      const t = await realToolContext()
      const page = await writeAt(t.sessionDir, 'work/image/m/index.html', PAGE)
      const layout = await measureLayout(processHost, {
        browser: realChrome(),
        pages: [page],
        canvas: { width: 800, height: 600 },
        workRoot: join(t.sessionDir, 'work/image/m'),
        signal: new AbortController().signal,
      })
      expect(layout.canvas).toEqual({ width: 800, height: 600 })
      const long = layout.boxes.find((b) => b.selector === 'p#long')
      expect(long?.text).toContain('far too long')
      const findings = checkOverflow(layout)
      expect(findings.map((f) => f.code)).toContain('text-overflow')
      expect(findings.some((f) => f.where === 'h1#ok')).toBe(false)
    },
  )
})
