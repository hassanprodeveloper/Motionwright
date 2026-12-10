import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { BrandKit } from '@shared/brand-kit'
import { DESIGN_TARGETS, VIDEO_TARGETS } from '@shared/design-targets'
import { takeVerifyPass } from './budget'
import { verifyLogo, verifyStill, verifyVideo } from './run'
import { fakeToolContext } from './testing/fake-context'
import { chromeWithLayout, fakeHost } from './testing/fake-host'
import { savedKit, textBox } from './testing/fixtures'

const yt = DESIGN_TARGETS['youtube-thumbnail']
const offBadge = textBox({ selector: '.time', rect: { x: 1100, y: 640, width: 120, height: 40 } })
const chrome = (boxes = [textBox()]) => fakeHost(chromeWithLayout({ canvas: yt.canvas, boxes }))
const html =
  '<html><head><style>h1{color:#fafafa;font-family:Poppins}</style></head><body><h1>Hi</h1></body></html>'

/** A thumbnail output whose v1 records its source (kernel v2 `OutputVersion.source`). */
async function stillSetup(kit?: BrandKit) {
  const ctx = await fakeToolContext(kit ? { state: { brandKitId: kit.id }, kits: [kit] } : {})
  const root = join(ctx.sessionDir, 'work', 'image', 'thumb')
  await mkdir(root, { recursive: true })
  await writeFile(join(root, 'index.html'), html)
  await writeFile(join(root, 'design.json'), JSON.stringify({ target: 'youtube-thumbnail' }))
  const out = await ctx.outputs.create({
    sessionId: ctx.session.id,
    kind: 'image',
    title: 'Thumb',
    destination: 'youtube-thumbnail',
    files: ['/r/image.png'],
    meta: { source: ['work/image/thumb/index.html'] },
  })
  return { ctx, outputId: out.id }
}

describe('AC-37 verify orchestration', () => {
  it('still: runs the checks, counts a pass and returns the contact sheet as preview', async () => {
    const { ctx, outputId } = await stillSetup()
    const o = await verifyStill({ ctx, outputId }, yt, yt.canvas, chrome([textBox(), offBadge]))
    expect(o.status).toBe('ok')
    if (o.status !== 'ok') return
    expect(o.summary).toMatch(/^Pass 1 of 3/)
    expect(o.summary).toContain('[safe-area]')
    expect(o.preview).toBe(join(ctx.sessionDir, 'verify', outputId, 'v1', 'contact-sheet.png'))
  })
  it('enforces the brand only when the session has a kit that exists', async () => {
    const lora = { family: 'Lora', weights: [400] }
    const withKit = await stillSetup(savedKit({ fonts: { heading: lora, body: lora } }))
    const o1 = await verifyStill(
      { ctx: withKit.ctx, outputId: withKit.outputId },
      yt,
      yt.canvas,
      chrome(),
    )
    expect(o1.status === 'ok' && o1.summary).toContain('[off-font]')
    const noKit = await stillSetup()
    const o2 = await verifyStill(
      { ctx: noKit.ctx, outputId: noKit.outputId },
      yt,
      yt.canvas,
      chrome(),
    )
    expect(o2.status === 'ok' && o2.summary).not.toContain('[off-font]')
  })
  it('refuses without running checks once 3 passes are used', async () => {
    const { ctx, outputId } = await stillSetup()
    for (let i = 0; i < 3; i++) await takeVerifyPass(ctx.sessionDir, outputId)
    const host = chrome()
    expect(await verifyStill({ ctx, outputId }, yt, yt.canvas, host)).toMatchObject({
      status: 'error',
    })
    expect(host.calls).toHaveLength(0)
  })
  it('unknown output, version, or a version without source is an error and costs no pass', async () => {
    const { ctx, outputId } = await stillSetup()
    const host = chrome()
    const unknown = '6f2feee9-84db-43e0-a597-1c2f42e5b0b8'
    const r1 = await verifyStill({ ctx, outputId: unknown }, yt, yt.canvas, host)
    expect(r1).toMatchObject({ status: 'error', fix: expect.any(String) })
    const r2 = await verifyStill({ ctx, outputId, versionId: 'v9' }, yt, yt.canvas, host)
    expect(r2).toMatchObject({ status: 'error' })
    await ctx.outputs.addVersion({ sessionId: ctx.session.id, outputId }, ['/r/x.png'])
    const r3 = await verifyStill({ ctx, outputId, versionId: 'v2' }, yt, yt.canvas, host)
    expect(r3).toMatchObject({ status: 'error', fix: expect.stringMatching(/again/) })
    expect(await takeVerifyPass(ctx.sessionDir, outputId)).toMatchObject({ pass: 1 })
  })
  it('video: hyperframes lint, timing checks and ffmpeg keyframes in one sheet', async () => {
    const ctx = await fakeToolContext()
    const root = join(ctx.sessionDir, 'work', 'video', 'launch')
    await mkdir(root, { recursive: true })
    await writeFile(
      join(root, 'index.html'),
      '<div id="root" data-composition-id="main" data-duration="90" data-width="1080" data-height="1920"></div>',
    )
    const out = await ctx.outputs.create({
      sessionId: ctx.session.id,
      kind: 'video',
      title: 'Launch',
      files: ['/r/draft.mp4'],
      meta: { seconds: 90, source: ['work/video/launch/index.html'] },
    })
    const host = fakeHost(async (call) => {
      if (call.args.includes('lint')) return { code: 1, stdout: '{"findings":[]}', stderr: '' }
      return chromeWithLayout({ canvas: yt.canvas, boxes: [] })(call)
    })
    const o = await verifyVideo(
      { ctx, outputId: out.id, frames: 4 },
      VIDEO_TARGETS['youtube-short'],
      host,
    )
    expect(o.status === 'ok' && o.summary).toContain('[timing-bounds]')
    expect(host.calls.some((c) => c.args.includes('lint'))).toBe(true)
    expect(host.calls.filter((c) => c.file === '/fake/ffmpeg')).toHaveLength(4)
  })
  it('logo: svg checks on the version files and a small-size sheet', async () => {
    const ctx = await fakeToolContext()
    const dir = join(ctx.sessionDir, 'work', 'logo', 'acme')
    await mkdir(dir, { recursive: true })
    await writeFile(
      join(dir, 'logo.svg'),
      '<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>',
    )
    const out = await ctx.outputs.create({
      sessionId: ctx.session.id,
      kind: 'logo',
      title: 'Acme logo',
      files: [join(dir, 'logo.svg')],
      meta: { source: ['work/logo/acme/logo.svg'] },
    })
    ctx.outputs.absolutePath = (_s, _o, rel) => join(dir, rel.replace(/^v\d+\//, ''))
    const o = await verifyLogo({ ctx, outputId: out.id }, chrome())
    expect(o.status === 'ok' && o.summary).toContain('[svg-unsafe]')
  })
})
