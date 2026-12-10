import { randomUUID } from 'node:crypto'
import { mkdtemp, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BrandKit, MAX_BRAND_KITS } from '@shared/brand-kit'
import { draftKit } from '../../../verify/testing/fixtures'
import { createBrandKitStore, kitSummary, kitText, kitsDir } from './store'

let tick = 0
const store = async () => {
  const data = await mkdtemp(join(tmpdir(), 'mw-data-'))
  const now = () => new Date(Date.UTC(2026, 11, 11, 10, 0, tick++))
  return { data, dir: kitsDir(data), s: createBrandKitStore(data, { now }) }
}

describe('AC-24 brand kit store', () => {
  it('creates kits as <data>/kits/<id>.json at version 1', async () => {
    const { dir, s } = await store()
    const kit = await s.create(draftKit(), { sourceSessionId: randomUUID() })
    expect(BrandKit.parse(kit)).toMatchObject({ version: 1, name: 'Acme' })
    expect(await readdir(dir)).toEqual([`${kit.id}.json`])
    expect(await s.get(kit.id)).toEqual(kit)
  })
  it('update merges the patch, bumps the version and removes fields set to null', async () => {
    const { s } = await store()
    const kit = await s.create(draftKit({ voice: { kind: 'preset', id: 'af_heart' } }))
    const next = await s.update(kit.id, { tone: 'calm', voice: null })
    expect(next).toMatchObject({ version: 2, tone: 'calm', name: 'Acme' })
    expect(next!.voice).toBeUndefined()
    expect(next!.updatedAt > kit.updatedAt).toBe(true)
    expect(await s.update(randomUUID(), { tone: 'x' })).toBeUndefined()
  })
  it('lists newest update first and skips broken files', async () => {
    const { dir, s } = await store()
    const a = await s.create(draftKit({ name: 'A' }))
    await s.create(draftKit({ name: 'B' }))
    await s.update(a.id, { tone: 'new' })
    await writeFile(join(dir, `${randomUUID()}.json`), '{broken')
    expect((await s.list()).map((k) => k.name)).toEqual(['A', 'B'])
  })
  it('remove deletes the file; get of a missing kit is undefined', async () => {
    const { s } = await store()
    const kit = await s.create(draftKit())
    expect(await s.remove(kit.id)).toBe(true)
    expect(await s.remove(kit.id)).toBe(false)
    expect(await s.get(kit.id)).toBeUndefined()
  })
  it('refuses more than MAX_BRAND_KITS kits', async () => {
    const { s } = await store()
    for (let i = 0; i < MAX_BRAND_KITS; i++) await s.create(draftKit({ name: `K${i}` }))
    await expect(s.create(draftKit())).rejects.toThrow(/50/)
  })
  it('summary swatch and agent text', async () => {
    const { s } = await store()
    const kit = await s.create(draftKit())
    expect(kitSummary(kit).swatch).toEqual(['#c2410c', '#f59e0b', '#0b0b0f', '#fafafa'])
    const text = kitText(kit)
    for (const part of [
      'Acme',
      'v1',
      'primary #c2410c',
      'Poppins',
      'Inter',
      'warm, direct',
      'No emoji icons',
    ])
      expect(text).toContain(part)
  })
})
