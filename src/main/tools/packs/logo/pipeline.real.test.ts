import { stat } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { processHost } from '../../../verify/process'
import { REAL, realRunContext, realToolContext } from '../../../verify/testing/real-tools'
import { runTool } from '../../../verify/testing/run-tool'
import { createLogoPack } from '.'
import { LogoExportPayload } from './inputs'

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#c2410c"/></svg>`

/** Manual smoke: logo_refine, logo_verify and logo_export end to end (see verify/testing/real-tools.ts). */
describe.skipIf(!REAL)('logo pack end to end with real Chrome', () => {
  it('refines, verifies with a size sheet and exports', { timeout: 180_000 }, async () => {
    const pack = createLogoPack(processHost)
    const t = await realToolContext()
    const refined = await runTool(
      pack,
      'logo_refine',
      { name: 'acme', title: 'Acme logo', svg: SVG },
      t,
    )
    expect(refined.status).toBe('ok')
    const out = t.outputs.all[0]!
    const verified = await runTool(pack, 'logo_verify', { outputId: out.id }, t)
    expect(verified.status).toBe('ok')
    const sheet = /[^"]*contact-sheet\.png/.exec(JSON.stringify(verified))?.[0]
    expect((await stat(sheet!)).size).toBeGreaterThan(0)

    const queued = await runTool(pack, 'logo_export', { outputId: out.id, sizes: [32, 128] }, t)
    expect(queued.status).toBe('queued')
    const job = t.enqueued[0]!
    const runner = pack.runners!.find((r) => r.kind === job.kind)!
    const ctx = realRunContext(t, { kind: job.kind, lane: 'still', payload: job.payload })
    await runner.run(LogoExportPayload.parse(job.payload), ctx)
    expect(t.outputs.all[0]!.versions.at(-1)!.files).toHaveLength(3)
  })
})
