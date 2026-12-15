import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fakeToolContext } from '../../../verify/testing/fake-context'
import { fakeHost } from '../../../verify/testing/fake-host'
import { runTool } from '../../../verify/testing/run-tool'
import { createVideoPack } from '.'

const pack = createVideoPack(fakeHost())
const index = { path: 'index.html', content: '<div id="root" data-composition-id="main"></div>' }
const write = { name: 'launch', target: 'youtube-short', files: [index] }

describe('AC-12 video_write', () => {
  it('writes into work/video/<name> and records the target', async () => {
    const ctx = await fakeToolContext()
    const o = await runTool(pack, 'video_write', write, ctx)
    expect(o).toMatchObject({ status: 'ok', summary: expect.stringContaining('index.html') })
    const root = join(ctx.sessionDir, 'work', 'video', 'launch')
    expect(await readFile(join(root, 'index.html'), 'utf8')).toBe(index.content)
    expect(JSON.parse(await readFile(join(root, 'composition.json'), 'utf8'))).toEqual({
      target: 'youtube-short',
    })
  })
  it('a refused path is an error with a fix and writes nothing', async () => {
    const ctx = await fakeToolContext()
    const o = await runTool(
      pack,
      'video_write',
      { ...write, files: [index, { path: '../escape.html', content: 'x' }] },
      ctx,
    )
    expect(o).toMatchObject({ status: 'error', fix: expect.any(String) })
    expect(existsSync(join(ctx.sessionDir, 'work', 'video', 'launch', 'index.html'))).toBe(false)
  })
})

describe('AC-13 video_render_draft', () => {
  it('enqueues a waited-on draft render on the render lane and returns queued', async () => {
    const ctx = await fakeToolContext()
    await runTool(pack, 'video_write', write, ctx)
    const o = await runTool(
      pack,
      'video_render_draft',
      { name: 'launch', title: 'Launch video' },
      ctx,
    )
    expect(o).toMatchObject({ status: 'queued', position: 0 })
    expect(ctx.enqueued).toEqual([
      expect.objectContaining({
        sessionId: ctx.session.id,
        lane: 'render',
        kind: 'video.render',
        waitedOn: true,
        label: 'Rendering draft of Launch video',
        payload: {
          sessionId: ctx.session.id,
          name: 'launch',
          title: 'Launch video',
          stage: 'draft',
          target: 'youtube-short',
        },
      }),
    ])
  })
  it('refuses a folder without a composition, enqueueing nothing', async () => {
    const ctx = await fakeToolContext()
    expect(
      await runTool(pack, 'video_render_draft', { name: 'nothing', title: 'X' }, ctx),
    ).toMatchObject({ status: 'error', fix: expect.stringContaining('video_write') })
    expect(ctx.enqueued).toEqual([])
  })
})

describe('AC-14 video_render_final', () => {
  it('needs an existing video output and enqueues a final render for it', async () => {
    const ctx = await fakeToolContext()
    await runTool(pack, 'video_write', write, ctx)
    const out = await ctx.outputs.create({
      sessionId: ctx.session.id,
      kind: 'video',
      title: 'Launch video',
      files: ['/r/draft.mp4'],
    })
    const o = await runTool(
      pack,
      'video_render_final',
      { name: 'launch', title: 'Launch video', outputId: out.id },
      ctx,
    )
    expect(o.status).toBe('queued')
    expect(ctx.enqueued[0]).toMatchObject({
      label: 'Rendering final of Launch video',
      payload: { stage: 'final', outputId: out.id },
    })
  })
  it('S5 carries alpha and its format into the job payload', async () => {
    const ctx = await fakeToolContext()
    await runTool(pack, 'video_write', write, ctx)
    const out = await ctx.outputs.create({
      sessionId: ctx.session.id,
      kind: 'video',
      title: 'Lower third',
      files: ['/r/draft.mp4'],
    })
    const base = { name: 'launch', title: 'Lower third', outputId: out.id }
    await runTool(pack, 'video_render_final', { ...base, alpha: true }, ctx)
    await runTool(pack, 'video_render_final', { ...base, alpha: true, alphaFormat: 'prores' }, ctx)
    await runTool(pack, 'video_render_final', base, ctx)
    expect(ctx.enqueued.map((e) => (e.payload as { alpha?: string }).alpha)).toEqual([
      'webm',
      'prores',
      undefined,
    ])
  })
  it('refuses an unknown output or one of another kind', async () => {
    const ctx = await fakeToolContext()
    await runTool(pack, 'video_write', write, ctx)
    const img = await ctx.outputs.create({
      sessionId: ctx.session.id,
      kind: 'image',
      title: 'Thumb',
      files: ['/r/t.png'],
    })
    for (const outputId of ['6f2feee9-84db-43e0-a597-1c2f42e5b0b8', img.id])
      expect(
        await runTool(pack, 'video_render_final', { name: 'launch', title: 'X', outputId }, ctx),
      ).toMatchObject({ status: 'error' })
    expect(ctx.enqueued).toEqual([])
  })
})
