import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fakeToolContext } from '../../../verify/testing/fake-context'
import { fakeHost } from '../../../verify/testing/fake-host'
import { savedKit } from '../../../verify/testing/fixtures'
import { runTool } from '../../../verify/testing/run-tool'
import { createLogoPack } from '.'

const pack = createLogoPack(fakeHost())

const svg = (fill: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><circle cx="256" cy="256" r="200" fill="${fill}"/></svg>`
const unsafe =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><script>x()</script></svg>'
const create = {
  name: 'acme',
  brandName: 'Acme',
  concepts: [
    { title: 'Dot', svg: svg('#c2410c') },
    { title: 'Ring', svg: svg('#0b0b0f') },
  ],
}

describe('AC-21 logo_create', () => {
  it('writes each concept and makes one logo output holding all of them', async () => {
    const ctx = await fakeToolContext()
    const o = await runTool(pack, 'logo_create', create, ctx)
    expect(o).toMatchObject({ status: 'ok', handles: [{ versionId: 'v1' }] })
    const root = join(ctx.sessionDir, 'work', 'logo', 'acme')
    expect(await readFile(join(root, 'concepts', '01.svg'), 'utf8')).toBe(create.concepts[0]!.svg)
    expect(ctx.outputs.all).toEqual([
      expect.objectContaining({ kind: 'logo', title: 'Acme logo concepts' }),
    ])
    expect(ctx.outputs.added[0]!.files.map((f) => f.split('/').slice(-2).join('/'))).toEqual([
      'concepts/01.svg',
      'concepts/02.svg',
    ])
  })
  it('an unsafe concept refuses the whole call and writes nothing', async () => {
    const ctx = await fakeToolContext()
    const o = await runTool(
      pack,
      'logo_create',
      { ...create, concepts: [create.concepts[0], { title: 'Bad', svg: unsafe }] },
      ctx,
    )
    expect(o).toMatchObject({ status: 'error', error: expect.stringContaining('Bad') })
    expect(existsSync(join(ctx.sessionDir, 'work', 'logo', 'acme'))).toBe(false)
    expect(ctx.outputs.all).toEqual([])
  })
})

describe('AC-22 logo_refine', () => {
  it('saves logo.svg as a new logo output, then as versions of it', async () => {
    const ctx = await fakeToolContext()
    const first = await runTool(
      pack,
      'logo_refine',
      { name: 'acme', title: 'Acme logo', svg: svg('#c2410c'), basedOn: 1 },
      ctx,
    )
    expect(first.status).toBe('ok')
    const outputId = ctx.outputs.all[0]!.id
    const second = await runTool(
      pack,
      'logo_refine',
      { name: 'acme', title: 'Acme logo', svg: svg('#f59e0b'), outputId, note: 'warmer' },
      ctx,
    )
    expect(second).toMatchObject({ status: 'ok', handles: [{ outputId, versionId: 'v2' }] })
    expect(ctx.outputs.added[1]!.meta).toMatchObject({ note: 'warmer' })
    expect(
      await readFile(join(ctx.sessionDir, 'work', 'logo', 'acme', 'logo.svg'), 'utf8'),
    ).toContain('#f59e0b')
  })
  it('reports off-palette colours when the session has a brand kit', async () => {
    const kit = savedKit()
    const ctx = await fakeToolContext({ state: { brandKitId: kit.id }, kits: [kit] })
    const o = await runTool(
      pack,
      'logo_refine',
      { name: 'acme', title: 'Acme logo', svg: svg('#7c3aed') },
      ctx,
    )
    expect(o.status === 'ok' && o.summary).toContain('[off-palette]')
  })
})

describe('AC-23 logo_export (tool)', () => {
  it('enqueues an export of the resolved version on the still lane', async () => {
    const ctx = await fakeToolContext()
    await runTool(
      pack,
      'logo_refine',
      { name: 'acme', title: 'Acme logo', svg: svg('#c2410c') },
      ctx,
    )
    const outputId = ctx.outputs.all[0]!.id
    expect(await runTool(pack, 'logo_export', { outputId, sizes: [32, 512] }, ctx)).toMatchObject({
      status: 'queued',
    })
    expect(ctx.enqueued[0]).toMatchObject({
      lane: 'still',
      kind: 'logo.export',
      waitedOn: true,
      label: 'Exporting Acme logo',
      payload: {
        sessionId: ctx.session.id,
        outputId,
        versionId: 'v1',
        sizes: [32, 512],
        background: 'transparent',
      },
    })
  })
  it('refuses a concept set (pick and refine one first) and unknown outputs', async () => {
    const ctx = await fakeToolContext()
    await runTool(pack, 'logo_create', create, ctx)
    const o = await runTool(pack, 'logo_export', { outputId: ctx.outputs.all[0]!.id }, ctx)
    expect(o).toMatchObject({ status: 'error', fix: expect.stringContaining('logo_refine') })
    expect(
      await runTool(pack, 'logo_export', { outputId: '6f2feee9-84db-43e0-a597-1c2f42e5b0b8' }, ctx),
    ).toMatchObject({ status: 'error' })
    expect(ctx.enqueued).toEqual([])
  })
})
