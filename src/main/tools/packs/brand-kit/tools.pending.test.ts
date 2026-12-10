import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { BrandKit } from '@shared/brand-kit'
import { fakeToolContext } from '../../../verify/testing/fake-context'
import { draftKit } from '../../../verify/testing/fixtures'
import { runTool } from '../../../verify/testing/run-tool'
import { pack } from '.'
import { createBrandKitStore } from './store'

async function setup() {
  const ctx = await fakeToolContext()
  return { kits: createBrandKitStore(ctx.dataDir), pack, ctx }
}

describe('AC-25 brand_create', () => {
  it('saves the kit, snapshots it as a brand-kit output and applies it to the session', async () => {
    const { kits, pack, ctx } = await setup()
    const o = await runTool(pack, 'brand_create', draftKit(), ctx)
    const [saved] = await kits.list()
    expect(o).toMatchObject({
      status: 'ok',
      summary: expect.stringContaining(saved!.id),
      handles: [{ versionId: 'v1' }],
    })
    expect(ctx.outputs.all[0]).toMatchObject({ kind: 'brand-kit', title: 'Acme' })
    const snapshot = ctx.outputs.added[0]!.files[0]!
    expect(BrandKit.parse(JSON.parse(await readFile(snapshot, 'utf8'))).id).toBe(saved!.id)
    expect(ctx.statePatches).toEqual([{ brandKitId: saved!.id }])
    expect((await kits.get(saved!.id))!.sourceSessionId).toBe(ctx.session.id)
  })
  it('apply false leaves the session alone', async () => {
    const { pack, ctx } = await setup()
    await runTool(pack, 'brand_create', { ...draftKit(), apply: false }, ctx)
    expect(ctx.statePatches).toEqual([])
  })
})

describe('AC-26 brand_update, brand_get, brand_list, brand_apply', () => {
  it('update makes a new kit version and a new output version', async () => {
    const { kits, pack, ctx } = await setup()
    await runTool(pack, 'brand_create', draftKit(), ctx)
    const [k] = await kits.list()
    const o = await runTool(
      pack,
      'brand_update',
      { id: k!.id, patch: { tone: 'calm' }, note: 'calmer tone' },
      ctx,
    )
    expect(o).toMatchObject({ status: 'ok', handles: [{ versionId: 'v2' }] })
    expect((await kits.get(k!.id))!.version).toBe(2)
    expect(ctx.outputs.added[1]!.meta).toMatchObject({ note: 'calmer tone' })
    expect(await runTool(pack, 'brand_update', { id: randomUUID(), patch: {} }, ctx)).toMatchObject(
      { status: 'error', fix: expect.stringContaining('brand_list') },
    )
  })
  it('update from a session with no output for the kit creates a brand-kit output there', async () => {
    const { kits, pack, ctx } = await setup()
    await runTool(pack, 'brand_create', draftKit(), ctx)
    const [k] = await kits.list()
    const other = await fakeToolContext({ dataDir: ctx.dataDir })
    const o = await runTool(pack, 'brand_update', { id: k!.id, patch: { tone: 'calm' } }, other)
    expect(o).toMatchObject({ status: 'ok', handles: [{ versionId: 'v1' }] })
    expect(other.outputs.all).toHaveLength(1)
    expect(other.outputs.all[0]).toMatchObject({ kind: 'brand-kit', sessionId: other.session.id })
    expect((await kits.get(k!.id))!.version).toBe(2)
  })
  it('get by id returns that kit even when another is applied', async () => {
    const { kits, pack, ctx } = await setup()
    await runTool(pack, 'brand_create', draftKit({ name: 'Podcast' }), ctx)
    await runTool(pack, 'brand_create', draftKit({ name: 'Bakery' }), ctx)
    const pod = (await kits.list()).find((k) => k.name === 'Podcast')!
    const o = await runTool(pack, 'brand_get', { id: pod.id }, ctx)
    expect(o.status === 'ok' && o.summary).toContain('Podcast')
    expect(await runTool(pack, 'brand_get', { id: randomUUID() }, ctx)).toMatchObject({
      status: 'error',
    })
  })
  it('get returns the session kit as text, or says there is none', async () => {
    const { pack, ctx } = await setup()
    expect(await runTool(pack, 'brand_get', {}, ctx)).toMatchObject({
      status: 'ok',
      summary: expect.stringMatching(/no brand kit/i),
    })
    await runTool(pack, 'brand_create', draftKit(), ctx)
    expect(await runTool(pack, 'brand_get', {}, ctx)).toMatchObject({
      status: 'ok',
      summary: expect.stringContaining('primary #c2410c'),
    })
  })
  it('list filters by name', async () => {
    const { pack, ctx } = await setup()
    await runTool(pack, 'brand_create', draftKit({ name: 'Podcast' }), ctx)
    await runTool(pack, 'brand_create', draftKit({ name: 'Bakery' }), ctx)
    const o = await runTool(pack, 'brand_list', { query: 'pod' }, ctx)
    expect(o.status === 'ok' && o.summary).toContain('Podcast')
    expect(o.status === 'ok' && o.summary).not.toContain('Bakery')
  })
  it('apply sets or clears the session kit and refuses unknown ids', async () => {
    const { kits, pack, ctx } = await setup()
    await runTool(pack, 'brand_create', { ...draftKit(), apply: false }, ctx)
    const [k] = await kits.list()
    await runTool(pack, 'brand_apply', { id: k!.id }, ctx)
    await runTool(pack, 'brand_apply', { id: null }, ctx)
    expect(ctx.statePatches).toEqual([{ brandKitId: k!.id }, { brandKitId: undefined }])
    expect(await runTool(pack, 'brand_apply', { id: randomUUID() }, ctx)).toMatchObject({
      status: 'error',
    })
  })
})
