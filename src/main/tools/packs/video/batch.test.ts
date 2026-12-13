import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fakeRunContext, fakeToolContext } from '../../../verify/testing/fake-context'
import type { FakeToolContext } from '../../../verify/testing/fake-context'
import { fakeHost } from '../../../verify/testing/fake-host'
import type { ProcessCall } from '../../../verify/testing/fake-host'
import { runTool } from '../../../verify/testing/run-tool'
import { JobPaused } from '../../job-paused'
import { createVideoPack } from '.'
import { createVideoBatchRunner } from './batch-runner'

const HTML = (extra = '<script src="row.js"></script>', seconds = 10) =>
  `<div data-composition-id="main" data-start="0" data-duration="${String(seconds)}" data-width="1080" data-height="1920">${extra}</div>`

async function withTemplate(html = HTML()) {
  const t = await fakeToolContext()
  const root = join(t.sessionDir, 'work', 'video', 'ads')
  await mkdir(root, { recursive: true })
  await writeFile(join(root, 'index.html'), html)
  await writeFile(join(root, 'composition.json'), JSON.stringify({ target: 'youtube-short' }))
  return { t, root }
}
const outFile = (c: ProcessCall) => c.args[c.args.indexOf('-o') + 1]!
const rendering =
  (failOn: string[] = []) =>
  async (c: ProcessCall) => {
    const dir = c.args[c.args.indexOf('render') + 1]!
    if (failOn.some((k) => dir.endsWith(k)))
      return { code: 1, stdout: '', stderr: '✗ boom in scene' }
    await writeFile(outFile(c), 'mp4')
    return { code: 0, stdout: '', stderr: '' }
  }
const payload = (t: FakeToolContext, over: Record<string, unknown> = {}) => ({
  sessionId: t.session.id,
  name: 'ads',
  title: 'Ads',
  stage: 'draft',
  target: 'youtube-short',
  rows: [{ city: 'Oslo' }, { city: 'Rome' }, { city: 'Lima' }],
  labelColumn: 'city',
  ...over,
})
async function run(
  t: FakeToolContext,
  host = fakeHost(rendering()),
  over = {},
  signal?: AbortSignal,
) {
  const p = payload(t, over)
  const ctx = fakeRunContext(t, { kind: 'video.batch', lane: 'render', payload: p })
  const runner = createVideoBatchRunner(host)
  return {
    host,
    ctx,
    result: await runner.run(runner.payload.parse(p), signal ? { ...ctx, signal } : ctx),
  }
}

describe('video_batch tool', () => {
  const pack = createVideoPack(fakeHost())
  const input = { name: 'ads', title: 'Ads', rows: [{ city: 'Oslo' }, { city: 'Rome' }] }
  it('queues one waited-on job on the render lane', async () => {
    const { t } = await withTemplate()
    const o = await runTool(pack, 'video_batch', { ...input, labelColumn: 'city' }, t)
    expect(o).toMatchObject({ status: 'queued' })
    expect(t.enqueued[0]).toMatchObject({
      lane: 'render',
      kind: 'video.batch',
      waitedOn: true,
      payload: { name: 'ads', stage: 'draft', target: 'youtube-short', labelColumn: 'city' },
    })
  })
  it('accepts csv', async () => {
    const { t } = await withTemplate()
    await runTool(pack, 'video_batch', { name: 'ads', title: 'A', csv: 'city\nOslo\nRome' }, t)
    expect(t.enqueued[0]!.payload).toMatchObject({ rows: [{ city: 'Oslo' }, { city: 'Rome' }] })
  })
  it('refuses a template without the row.js tag, with the fix', async () => {
    const { t } = await withTemplate(HTML(''))
    const o = await runTool(pack, 'video_batch', input, t)
    expect(o).toMatchObject({ status: 'error', fix: expect.stringContaining('row.js') })
    expect(t.enqueued).toEqual([])
  })
  it('refuses bad keys, too many rows, both/neither table, unknown label column, long template', async () => {
    const { t } = await withTemplate()
    const bad = async (extra: object) =>
      runTool(pack, 'video_batch', { name: 'ads', title: 'A', ...extra }, t)
    expect(await bad({ rows: [{ 'x y': 1 }] })).toMatchObject({ status: 'error' })
    expect(await bad({ rows: Array.from({ length: 51 }, () => ({ a: 1 })) })).toMatchObject({
      status: 'error',
      error: expect.stringContaining('too many'),
    })
    expect(await bad({})).toMatchObject({ status: 'error' })
    expect(await bad({ rows: [{ a: 1 }], csv: 'a\n1' })).toMatchObject({ status: 'error' })
    expect(await bad({ rows: [{ a: 1 }], labelColumn: 'zz' })).toMatchObject({ status: 'error' })
    const long = await withTemplate(HTML(undefined, 600))
    expect(await runTool(pack, 'video_batch', input, long.t)).toMatchObject({
      status: 'error',
      error: expect.stringContaining('at most'),
    })
    expect(t.enqueued).toEqual([])
  })
})

describe('video.batch runner', () => {
  it('renders every row in its own folder and saves ONE output with one version per row', async () => {
    const { t, root } = await withTemplate()
    const { host, ctx, result } = await run(t)
    expect(host.calls).toHaveLength(3)
    expect(await readFile(join(root, 'batch', '002', 'row.js'), 'utf8')).toBe(
      'window.__ROW = {"city":"Rome"};\n',
    )
    expect(ctx.outputs.all).toHaveLength(1)
    expect(ctx.outputs.all[0]!.versions.map((v) => v.note)).toEqual([
      'draft: Oslo',
      'draft: Rome',
      'draft: Lima',
    ])
    expect(result.handles).toHaveLength(3)
    expect(ctx.reports.map((r) => r.step).filter((s) => s?.startsWith('Rendering'))).toEqual([
      'Rendering 1 of 3',
      'Rendering 2 of 3',
      'Rendering 3 of 3',
    ])
  })
  it('numbers the versions when there is no label column and adds to a given output', async () => {
    const { t } = await withTemplate()
    const out = await t.outputs.create({
      sessionId: t.session.id,
      kind: 'video',
      title: 'Ads',
      destination: 'youtube-short',
      files: ['/x.mp4'],
    })
    const { ctx } = await run(t, fakeHost(rendering()), {
      labelColumn: undefined,
      outputId: out.id,
    })
    expect(ctx.outputs.all).toHaveLength(1)
    expect(ctx.outputs.all[0]!.versions.map((v) => v.note)).toEqual([
      undefined,
      'draft: Row 1',
      'draft: Row 2',
      'draft: Row 3',
    ])
  })
  it('renders the rows that work and names the failed one by label', async () => {
    const { t } = await withTemplate()
    const { result, ctx } = await run(t, fakeHost(rendering(['002'])))
    expect(ctx.outputs.all[0]!.versions).toHaveLength(2)
    expect(result.summary).toContain('Rendered 2 of 3')
    expect(result.summary).toContain('Rome: boom in scene')
  })
  it('fails when no row renders', async () => {
    const { t } = await withTemplate()
    await expect(run(t, fakeHost(rendering(['001', '002', '003'])))).rejects.toThrow(
      /No row rendered/,
    )
  })
  it('resumes: skips rows whose render is intact, re-renders changed rows', async () => {
    const { t } = await withTemplate()
    await run(t)
    const again = await run(t, fakeHost(rendering()), {
      rows: [{ city: 'Oslo' }, { city: 'Paris' }, { city: 'Lima' }],
    })
    expect(again.host.calls).toHaveLength(1)
    expect(again.host.calls[0]!.args.join(' ')).toContain('002')
  })
  it('stops at a row boundary when paused or cancelled', async () => {
    const { t, root } = await withTemplate()
    const p = payload(t)
    const ctx = fakeRunContext(t, { kind: 'video.batch', lane: 'render', payload: p })
    const runner = createVideoBatchRunner(fakeHost(rendering()))
    await expect(
      runner.run(runner.payload.parse(p), { ...ctx, pauseRequested: () => true }),
    ).rejects.toBeInstanceOf(JobPaused)
    const ac = new AbortController()
    ac.abort()
    await expect(run(t, undefined, {}, ac.signal)).rejects.toThrow(/cancelled/)
    expect(existsSync(join(root, 'batch', '001', 'renders'))).toBe(false)
  })
})
