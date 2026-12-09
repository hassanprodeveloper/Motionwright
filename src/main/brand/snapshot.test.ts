import { mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { BrandKit } from '@shared/brand'
import { readSnapshot, removeSnapshot, snapshotKit } from './snapshot'
import { createBrandStore } from './store'
import type { BrandStore } from './store'
import { input } from './test-kit'

let dir: string
let gen: string
let store: BrandStore
let kit: BrandKit

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-snap-'))
  gen = join(dir, 'generation')
  await mkdir(join(gen, 'composition'), { recursive: true })
  store = createBrandStore({ root: join(dir, 'kits'), trashRoot: join(dir, 'trash') })
  const made = await store.create(input())
  await mkdir(store.assetsDir(made.id), { recursive: true })
  await writeFile(join(store.assetsDir(made.id), 'logo.png'), 'LOGO')
  await writeFile(join(store.assetsDir(made.id), 'heading.woff2'), 'HFONT')
  kit = await store.save({
    ...made,
    logo: { file: 'logo.png', width: 10, height: 5 },
    fonts: { ...made.fonts, heading: { family: 'Inter', asset: 'heading.woff2' } },
  })
})

describe('brand snapshot', () => {
  it('copies kit.json to brand.json and the assets into composition/brand', async () => {
    await snapshotKit(gen, kit, store.assetsDir(kit.id))
    expect(JSON.parse(await readFile(join(gen, 'brand.json'), 'utf8')).name).toBe('Acme')
    expect(await readFile(join(gen, 'composition/brand/logo.png'), 'utf8')).toBe('LOGO')
    expect(await readFile(join(gen, 'composition/brand/fonts/heading.woff2'), 'utf8')).toBe('HFONT')
    expect(await readdir(join(gen, 'composition/brand/fonts'))).toEqual(['heading.woff2'])
  })

  it('is not touched when the kit is changed or deleted afterwards', async () => {
    await snapshotKit(gen, kit, store.assetsDir(kit.id))
    await store.update(kit.id, { ...input('Changed'), tone: 'Other' })
    await store.remove(kit.id)
    expect((await readSnapshot(gen))?.name).toBe('Acme')
    expect(await readFile(join(gen, 'composition/brand/logo.png'), 'utf8')).toBe('LOGO')
  })

  it('replaces the previous snapshot completely when the kit is switched', async () => {
    await snapshotKit(gen, kit, store.assetsDir(kit.id))
    const plain = await store.create(input('Plain'))
    await snapshotKit(gen, plain, store.assetsDir(plain.id))
    expect((await readSnapshot(gen))?.name).toBe('Plain')
    expect(await readdir(join(gen, 'composition/brand')).catch(() => [])).toEqual([])
  })

  it('removes the snapshot when the kit is cleared', async () => {
    await snapshotKit(gen, kit, store.assetsDir(kit.id))
    await removeSnapshot(gen)
    expect(await readSnapshot(gen)).toBeUndefined()
    expect(await readdir(join(gen, 'composition'))).toEqual([])
  })

  it('reads nothing from a missing or broken brand.json', async () => {
    expect(await readSnapshot(gen)).toBeUndefined()
    await writeFile(join(gen, 'brand.json'), 'nope')
    expect(await readSnapshot(gen)).toBeUndefined()
  })
})
