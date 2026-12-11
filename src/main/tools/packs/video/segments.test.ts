import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fakeRunContext, fakeToolContext } from '../../../verify/testing/fake-context'
import { fakeHost } from '../../../verify/testing/fake-host'
import { runTool } from '../../../verify/testing/run-tool'
import { createVideoPack } from '.'
import { createVideoRenderRunner } from './runner'
import { segmentRender, segmentRoot } from './segments'

const pack = createVideoPack(fakeHost())
const index = { path: 'index.html', content: '<div id="root" data-composition-id="main"></div>' }

describe('video segments (spec 054 AC-8, AC-9)', () => {
  it('AC-8: video_write with a segment writes its own composition in segments/<n>', async () => {
    const ctx = await fakeToolContext()
    const base = { name: 'long', target: 'youtube-video', files: [index] }
    const one = await runTool(pack, 'video_write', { ...base, segment: 1 }, ctx)
    expect(one).toMatchObject({ status: 'ok', summary: expect.stringContaining('segments/1') })
    await runTool(pack, 'video_write', { ...base, segment: 2 }, ctx)
    const root = join(ctx.sessionDir, 'work', 'video', 'long')
    for (const n of [1, 2]) {
      const dir = segmentRoot(root, n)
      expect(await readFile(join(dir, 'index.html'), 'utf8')).toBe(index.content)
      expect(JSON.parse(await readFile(join(dir, 'composition.json'), 'utf8'))).toEqual({
        target: 'youtube-video',
      })
    }
    expect(segmentRoot(root)).toBe(root)
  })

  it('AC-9: a render job is queued for one segment and says which', async () => {
    const ctx = await fakeToolContext()
    await runTool(
      pack,
      'video_write',
      { name: 'long', target: 'youtube-video', files: [index], segment: 3 },
      ctx,
    )
    const asked = { name: 'long', title: 'Long', segment: 3 }
    expect(await runTool(pack, 'video_render_draft', asked, ctx)).toMatchObject({
      status: 'queued',
    })
    expect(ctx.enqueued[0]).toMatchObject({
      label: 'Rendering draft of Long (segment 3)',
      payload: { name: 'long', segment: 3, stage: 'draft', target: 'youtube-video' },
    })
    const whole = await runTool(pack, 'video_render_draft', { name: 'long', title: 'Long' }, ctx)
    expect(whole).toMatchObject({ status: 'error' }) // no unsegmented composition
  })

  it('AC-9: the runner renders inside the segment folder and keeps segment sources out of others', async () => {
    const t = await fakeToolContext()
    const root = join(t.sessionDir, 'work', 'video', 'long')
    await mkdir(segmentRoot(root, 2), { recursive: true })
    await writeFile(join(segmentRoot(root, 2), 'index.html'), '<div></div>')
    const payload = {
      sessionId: t.session.id,
      name: 'long',
      title: 'Long',
      stage: 'draft',
      target: 'youtube-video',
      segment: 2,
    }
    const host = fakeHost(async (call) => {
      await writeFile(call.args[call.args.indexOf('-o') + 1] ?? '', 'mp4')
      return { code: 0, stdout: '', stderr: '' }
    })
    const runner = createVideoRenderRunner(host)
    const ctx = fakeRunContext(t, { kind: 'video.render', lane: 'render', payload })
    await runner.run(runner.payload.parse(payload), ctx)
    expect(host.calls[0]?.args).toContain(segmentRoot(root, 2))
    expect(host.calls[0]?.args).toContain(segmentRender(root, 2, 'draft'))
    expect(ctx.outputs.added[0]?.meta).toMatchObject({
      source: ['work/video/long/segments/2/index.html'],
    })
  })
})
