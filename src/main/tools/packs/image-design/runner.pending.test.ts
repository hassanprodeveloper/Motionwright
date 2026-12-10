import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fakeRunContext, fakeToolContext } from '../../../verify/testing/fake-context'
import { fakeHost } from '../../../verify/testing/fake-host'
import { createImageExportRunner } from './runner'

const CANVAS: Record<string, { width: number; height: number }> = {
  'youtube-thumbnail': { width: 1280, height: 720 },
  'instagram-carousel': { width: 1080, height: 1350 },
  'linkedin-document': { width: 1080, height: 1350 },
  poster: { width: 1080, height: 1620 },
}

async function setup(
  target: string,
  files: Record<string, string>,
  format: string,
  missing?: string[],
) {
  const tctx = await fakeToolContext()
  const root = join(tctx.sessionDir, 'work', 'image', 'd')
  for (const [path, content] of Object.entries(files)) {
    await mkdir(join(root, path, '..'), { recursive: true })
    await writeFile(join(root, path), content)
  }
  const payload = {
    sessionId: tctx.session.id,
    name: 'd',
    title: 'Design',
    target,
    canvas: CANVAS[target],
    format,
  }
  const ctx = fakeRunContext(tctx, { kind: 'image.export', lane: 'still', payload, missing })
  return { ctx, payload }
}

describe('AC-19 image.export runner', () => {
  it('screenshots a single design at the exact canvas into a new image output', async () => {
    const { ctx, payload } = await setup(
      'youtube-thumbnail',
      { 'index.html': '<html><head></head><body>Hi</body></html>' },
      'jpg',
    )
    const host = fakeHost()
    const runner = createImageExportRunner(host)
    const r = await runner.run(runner.payload.parse(payload), ctx)
    expect(host.calls[0]!.args).toEqual(
      expect.arrayContaining(['--window-size=1280,720', '--host-resolver-rules=MAP * ~NOTFOUND']),
    )
    expect(host.calls[0]!.args.find((a) => a.startsWith('--screenshot='))).toMatch(/\.png$/)
    expect(host.calls[1]).toMatchObject({ file: '/fake/ffmpeg' })
    expect(host.calls[1]!.args.at(-1)).toMatch(/\.jpg$/)
    expect(ctx.outputs.added[0]!.files).toEqual([expect.stringMatching(/image\.jpg$/)])
    expect(ctx.outputs.all[0]).toMatchObject({
      kind: 'image',
      destination: 'youtube-thumbnail',
      title: 'Design',
    })
    expect(ctx.outputs.added[0]!.meta).toMatchObject({
      width: 1280,
      height: 720,
      source: ['work/image/d/index.html'],
    })
    expect(r.handles).toHaveLength(1)
  })
  it('exports carousel slides in order as one version', async () => {
    const page = '<html><head></head><body>s</body></html>'
    const { ctx, payload } = await setup(
      'instagram-carousel',
      { 'slides/01.html': page, 'slides/02.html': page, 'slides/03.html': page },
      'png',
    )
    const runner = createImageExportRunner(fakeHost())
    await runner.run(runner.payload.parse(payload), ctx)
    expect(ctx.outputs.added[0]!.files.map((f) => f.split('/').at(-1))).toEqual([
      'slide-01.png',
      'slide-02.png',
      'slide-03.png',
    ])
    expect(ctx.reports.at(-1)).toMatchObject({ step: 'Page 3 of 3' })
  })
  it('prints a PDF post into a pdf output with page previews', async () => {
    const html =
      '<html><head></head><body><section class="page">1</section><section class="page">2</section></body></html>'
    const { ctx, payload } = await setup('linkedin-document', { 'index.html': html }, 'pdf')
    const host = fakeHost()
    const runner = createImageExportRunner(host)
    await runner.run(runner.payload.parse(payload), ctx)
    expect(host.calls.some((c) => c.args.some((a) => a.startsWith('--print-to-pdf=')))).toBe(true)
    expect(ctx.outputs.all[0]!.kind).toBe('pdf')
    expect(ctx.outputs.added[0]!.files[0]).toMatch(/\.pdf$/)
  })
  it('a jpg export without ffmpeg throws with the Setup hint', async () => {
    const page = { 'index.html': '<html><head></head><body></body></html>' }
    const { ctx, payload } = await setup('poster', page, 'jpg', ['ffmpeg'])
    const runner = createImageExportRunner(fakeHost())
    await expect(runner.run(runner.payload.parse(payload), ctx)).rejects.toThrow(
      /ffmpeg is not installed.*Setup/,
    )
  })
  it('throws on a missing browser, a bad plan, or a page pointing outside the folder', async () => {
    const ok = await setup(
      'poster',
      { 'index.html': '<html><head></head><body></body></html>' },
      'png',
      ['browser'],
    )
    const missing = createImageExportRunner(fakeHost())
    await expect(missing.run(missing.payload.parse(ok.payload), ok.ctx)).rejects.toThrow(
      /Chrome is not installed.*Setup/,
    )
    const none = await setup('poster', {}, 'png')
    const runner = createImageExportRunner(fakeHost())
    await expect(runner.run(runner.payload.parse(none.payload), none.ctx)).rejects.toThrow(
      /index\.html/,
    )
    const out = await setup('poster', { 'index.html': '<img src="../../../secret.png">' }, 'png')
    await expect(runner.run(runner.payload.parse(out.payload), out.ctx)).rejects.toThrow(/outside/)
  })
})
