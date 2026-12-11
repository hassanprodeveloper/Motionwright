import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseHTML } from 'linkedom'
import { describe, expect, it } from 'vitest'
import { fakeRunContext, fakeToolContext } from '../../../verify/testing/fake-context'
import { fakeHost } from '../../../verify/testing/fake-host'
import { createLogoExportRunner, logoPageHtml } from './runner'

const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><circle cx="256" cy="256" r="200"/></svg>'

async function setup(sizes: number[], missing?: string[]) {
  const t = await fakeToolContext()
  const dir = join(t.sessionDir, 'outputs', 'logo')
  await mkdir(join(dir, 'v1'), { recursive: true })
  await writeFile(join(dir, 'v1', 'logo.svg'), svg)
  const out = await t.outputs.create({
    sessionId: t.session.id,
    kind: 'logo',
    title: 'Acme logo',
    files: [join(dir, 'v1', 'logo.svg')],
  })
  t.outputs.absolutePath = (_s, _o, rel) => join(dir, rel)
  const payload = {
    sessionId: t.session.id,
    outputId: out.id,
    versionId: 'v1',
    sizes,
    background: 'transparent',
  }
  return {
    ctx: fakeRunContext(t, { kind: 'logo.export', lane: 'still', payload, missing }),
    payload,
    outputId: out.id,
  }
}

describe('AC-23 logo.export runner', () => {
  it('rasterises one PNG per size and adds a version with the svg first and PNGs ascending', async () => {
    const { ctx, payload, outputId } = await setup([512, 32])
    const host = fakeHost()
    const runner = createLogoExportRunner(host)
    const r = await runner.run(runner.payload.parse(payload), ctx)
    expect(host.calls.map((c) => c.args.find((a) => a.startsWith('--window-size=')))).toEqual([
      '--window-size=32,32',
      '--window-size=512,512',
    ])
    expect(ctx.outputs.added[1]!.files.map((f) => f.split('/').at(-1))).toEqual([
      'logo.svg',
      'logo-32.png',
      'logo-512.png',
    ])
    expect(r.handles).toEqual([{ outputId, versionId: 'v2' }])
    expect(ctx.reports.at(-1)).toMatchObject({ step: 'Size 2 of 2' })
  })
  it('throws when the browser is missing', async () => {
    const { ctx, payload } = await setup([64], ['browser'])
    const runner = createLogoExportRunner(fakeHost())
    await expect(runner.run(runner.payload.parse(payload), ctx)).rejects.toThrow(/not installed/)
  })
  it('the page holds only the svg, inline and without scripts', () => {
    const { document } = parseHTML(logoPageHtml(svg, 64, '#ffffff'))
    expect(document.querySelectorAll('body svg')).toHaveLength(1)
    expect(document.querySelector('circle')).not.toBeNull()
    expect(document.querySelector('script')).toBeNull()
  })
  it('a transparent background makes Chrome capture with an alpha channel', async () => {
    const { ctx, payload } = await setup([64])
    const host = fakeHost()
    const runner = createLogoExportRunner(host)
    await runner.run(runner.payload.parse(payload), ctx)
    expect(host.calls[0]!.args).toContain('--default-background-color=00000000')
    const white = await setup([64])
    const h2 = fakeHost()
    const r2 = createLogoExportRunner(h2)
    await r2.run(r2.payload.parse({ ...white.payload, background: '#ffffff' }), white.ctx)
    expect(h2.calls[0]!.args).not.toContain('--default-background-color=00000000')
  })
})
