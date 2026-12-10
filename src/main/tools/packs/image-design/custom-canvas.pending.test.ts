import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fakeToolContext } from '../../../verify/testing/fake-context'
import { chromeWithLayout, fakeHost } from '../../../verify/testing/fake-host'
import { textBox } from '../../../verify/testing/fixtures'
import { runTool } from '../../../verify/testing/run-tool'
import { createImageDesignPack } from '.'

const size = { width: 1000, height: 1000 }
const index = { path: 'index.html', content: '<html><body><h1>Sale</h1></body></html>' }
const write = { name: 'ad', target: 'ad-square', size, files: [index] }

describe('AC-17 custom canvas sizes', () => {
  it('image_write records the custom size in design.json and reports it', async () => {
    const ctx = await fakeToolContext()
    const o = await runTool(createImageDesignPack(fakeHost()), 'image_write', write, ctx)
    expect(o).toMatchObject({ status: 'ok', summary: expect.stringContaining('1000x1000') })
    const design = join(ctx.sessionDir, 'work', 'image', 'ad', 'design.json')
    expect(JSON.parse(await readFile(design, 'utf8'))).toEqual({ target: 'ad-square', size })
  })
  it('image_export puts the custom canvas in the job payload', async () => {
    const ctx = await fakeToolContext()
    const pack = createImageDesignPack(fakeHost())
    await runTool(pack, 'image_write', write, ctx)
    await runTool(pack, 'image_export', { name: 'ad', title: 'Sale ad' }, ctx)
    expect(ctx.enqueued[0]!.payload).toMatchObject({ target: 'ad-square', canvas: size })
  })
  it('image_verify measures the page at the custom canvas', async () => {
    const ctx = await fakeToolContext()
    const host = fakeHost(chromeWithLayout({ canvas: size, boxes: [textBox()] }))
    const pack = createImageDesignPack(host)
    await runTool(pack, 'image_write', write, ctx)
    const out = await ctx.outputs.create({
      sessionId: ctx.session.id,
      kind: 'image',
      title: 'Sale ad',
      destination: 'ad-square',
      files: ['/r/image.png'],
      meta: { source: ['work/image/ad/index.html'] },
    })
    expect(await runTool(pack, 'image_verify', { outputId: out.id }, ctx)).toMatchObject({
      status: 'ok',
    })
    expect(host.calls[0]!.args).toContain('--window-size=1000,1000')
  })
})
