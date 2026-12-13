import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fakeRunContext, fakeToolContext } from '../../../verify/testing/fake-context'
import type { FakeToolContext } from '../../../verify/testing/fake-context'
import { fakeHost } from '../../../verify/testing/fake-host'
import type { ProcessCall } from '../../../verify/testing/fake-host'
import { createVideoRenderRunner } from './runner'

async function setup(
  payload: Record<string, unknown> = {},
  missing?: string[],
  t?: FakeToolContext,
) {
  const tctx = t ?? (await fakeToolContext())
  await mkdir(join(tctx.sessionDir, 'work', 'video', 'launch'), { recursive: true })
  await writeFile(
    join(tctx.sessionDir, 'work', 'video', 'launch', 'index.html'),
    '<div id="root"></div>',
  )
  const p = {
    sessionId: tctx.session.id,
    name: 'launch',
    title: 'Launch',
    stage: 'draft',
    target: 'youtube-short',
    ...payload,
  }
  const ctx = fakeRunContext(tctx, { kind: 'video.render', lane: 'render', payload: p, missing })
  return { ctx, p }
}
const progress = (code: string, pct: number) => `@hf-progress ${JSON.stringify({ code, pct })}`
const ok = async (call: ProcessCall, onLine?: (l: string) => void) => {
  onLine?.(progress('capture', 40))
  onLine?.('decorative bar ████')
  onLine?.(progress('encode', 90))
  await writeFile(call.args[call.args.indexOf('-o') + 1]!, 'mp4')
  return { code: 0, stdout: '', stderr: '' }
}

describe('AC-15 video.render runner', () => {
  it('runs hyperframes with our tools, reports progress and makes a video output with its source', async () => {
    const { ctx, p } = await setup()
    const host = fakeHost(ok)
    const runner = createVideoRenderRunner(host)
    const r = await runner.run(runner.payload.parse(p), ctx)
    const call = host.calls[0]!
    expect(call.file).toBe(process.execPath)
    expect(call.args).toEqual(
      expect.arrayContaining([
        '/fake/hyperframes.js',
        'render',
        '--quality',
        'draft',
        '--fps',
        '15',
      ]),
    )
    expect(call.env).toMatchObject({
      HYPERFRAMES_BROWSER_PATH: '/fake/chrome',
      HYPERFRAMES_NO_TELEMETRY: '1',
    })
    expect(ctx.reports.map((x) => x.progress)).toEqual([0.4, 0.9])
    expect(ctx.outputs.all[0]).toMatchObject({
      kind: 'video',
      title: 'Launch',
      destination: 'youtube-short',
    })
    expect(ctx.outputs.added[0]!.meta).toMatchObject({
      width: 1080,
      height: 1920,
      note: 'draft',
      source: ['work/video/launch/index.html'],
    })
    expect(r.handles).toEqual([{ outputId: ctx.outputs.all[0]!.id, versionId: 'v1' }])
  })
  it('keeps placed libs/*.js out of the version source (not authored, not brand-checked)', async () => {
    const { ctx, p } = await setup()
    const libs = join(ctx.sessionDir, 'work', 'video', 'launch', 'libs')
    await mkdir(libs, { recursive: true })
    await writeFile(join(libs, 'three.js'), 'var THREE={}')
    await writeFile(join(ctx.sessionDir, 'work', 'video', 'launch', 'main.js'), 'x')
    const runner = createVideoRenderRunner(fakeHost(ok))
    await runner.run(runner.payload.parse(p), ctx)
    expect(ctx.outputs.added[0]!.meta).toMatchObject({
      source: ['work/video/launch/index.html', 'work/video/launch/main.js'],
    })
  })
  it('final adds a version to the given output at the target frame rate', async () => {
    const t = await fakeToolContext()
    const out = await t.outputs.create({
      sessionId: t.session.id,
      kind: 'video',
      title: 'Launch',
      files: ['/r/draft.mp4'],
    })
    const { ctx, p } = await setup({ stage: 'final', outputId: out.id }, undefined, t)
    const host = fakeHost(ok)
    const runner = createVideoRenderRunner(host)
    const r = await runner.run(runner.payload.parse(p), ctx)
    expect(host.calls[0]!.args).toEqual(
      expect.arrayContaining(['--quality', 'looks', '--fps', '30']),
    )
    expect(r.handles).toEqual([{ outputId: out.id, versionId: 'v2' }])
  })
  it('S5 alpha: renders a webm (or mov) and says so in the note and summary', async () => {
    for (const [alpha, ext] of [
      ['webm', 'webm'],
      ['prores', 'mov'],
    ] as const) {
      const { ctx, p } = await setup({ stage: 'final', alpha })
      const host = fakeHost(ok)
      const runner = createVideoRenderRunner(host)
      const r = await runner.run(runner.payload.parse(p), ctx)
      const args = host.calls[0]!.args
      expect(args).toEqual(expect.arrayContaining(['--format', alpha === 'webm' ? 'webm' : 'mov']))
      expect(args[args.indexOf('-o') + 1]).toMatch(new RegExp(`final\\.${ext}$`))
      expect(ctx.outputs.added[0]!.files[0]).toMatch(new RegExp(`\\.${ext}$`))
      expect(ctx.outputs.added[0]!.meta?.note).toBe(`final (transparent ${alpha})`)
      expect(r.summary).toMatch(/transparent/)
    }
  })
  it('throws the readable failure message with paths shortened', async () => {
    const { ctx, p } = await setup()
    const dir = join(ctx.sessionDir, 'work', 'video', 'launch')
    const stderr = `\u001b[31m✗ Composition error\u001b[0m\n  ${dir}/index.html: missing data-duration\n`
    const runner = createVideoRenderRunner(fakeHost(() => ({ code: 1, stdout: '', stderr })))
    await expect(runner.run(runner.payload.parse(p), ctx)).rejects.toThrow(
      /Composition error\n<project>\/index.html: missing data-duration/,
    )
    expect(ctx.outputs.all).toEqual([])
  })
  it('fails when the process exits 0 without a file, or a module is missing', async () => {
    const { ctx, p } = await setup()
    const runner = createVideoRenderRunner(fakeHost(() => ({ code: 0, stdout: '', stderr: '' })))
    await expect(runner.run(runner.payload.parse(p), ctx)).rejects.toThrow(/no video file/)
    const gone = await setup({}, ['hyperframes'])
    const host = fakeHost()
    const r2 = createVideoRenderRunner(host)
    await expect(r2.run(r2.payload.parse(gone.p), gone.ctx)).rejects.toThrow(
      /HyperFrames is not installed.*Setup/,
    )
    expect(host.calls).toEqual([])
    expect(existsSync(join(gone.ctx.sessionDir, 'work', 'video', 'launch', 'renders'))).toBe(false)
  })
})
