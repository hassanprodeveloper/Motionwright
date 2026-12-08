import { mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { BrandKitInput } from '@shared/brand'
import { createBrandStore } from './store'
import type { BrandStore } from './store'

export const input = (name = 'Acme'): BrandKitInput => ({
  name,
  colors: {
    primary: '#112233',
    secondary: '#445566',
    accent: '#ff5500',
    background: '#ffffff',
    text: '#000000',
  },
  fonts: { heading: { family: 'Inter' }, body: { family: 'Georgia' } },
  style: null,
  voice: null,
  tone: 'Friendly',
})

let dir: string
let store: BrandStore
const skipped: string[] = []

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-brand-'))
  skipped.length = 0
  store = createBrandStore({
    root: join(dir, 'brand-kits'),
    trashRoot: join(dir, 'trash'),
    onSkip: (reason) => skipped.push(reason),
  })
})

describe('brand store', () => {
  it('starts empty and creates a kit as plain files', async () => {
    expect(await store.list()).toEqual([])
    const kit = await store.create(input())
    expect(kit.logo).toBeNull()
    const json = JSON.parse(await readFile(join(dir, 'brand-kits', kit.id, 'kit.json'), 'utf8'))
    expect(json.name).toBe('Acme')
    expect(await store.get(kit.id)).toEqual(kit)
  })

  it('lists newest first', async () => {
    const a = await store.create(input('A'))
    await new Promise((r) => setTimeout(r, 5))
    const b = await store.create(input('B'))
    expect((await store.list()).map((k) => k.id)).toEqual([b.id, a.id])
  })

  it('updates fields and keeps uploaded assets and the logo', async () => {
    const kit = await store.create(input())
    await store.save({
      ...kit,
      logo: { file: 'logo.png', width: 10, height: 10 },
      fonts: { ...kit.fonts, heading: { family: 'Inter', asset: 'heading.woff2' } },
    })
    const next = await store.update(kit.id, { ...input('Renamed'), tone: 'Bold' })
    expect(next.name).toBe('Renamed')
    expect(next.logo?.file).toBe('logo.png')
    expect(next.fonts.heading.asset).toBe('heading.woff2')
    expect(next.updatedAt >= kit.updatedAt).toBe(true)
  })

  it('refuses invalid input and unknown ids with a plain message', async () => {
    await expect(store.create({ ...input(), name: ' ' })).rejects.toThrow()
    await expect(store.update(crypto.randomUUID(), input())).rejects.toThrow(/not found/i)
  })

  it('duplicates as "Copy of X" and copies the assets', async () => {
    const kit = await store.create(input('Acme'))
    await mkdir(store.assetsDir(kit.id), { recursive: true })
    await writeFile(join(store.assetsDir(kit.id), 'logo.png'), 'png')
    const copy = await store.duplicate(kit.id)
    expect(copy.name).toBe('Copy of Acme')
    expect(copy.id).not.toBe(kit.id)
    expect(await readFile(join(store.assetsDir(copy.id), 'logo.png'), 'utf8')).toBe('png')
  })

  it('keeps a duplicate name within 60 characters', async () => {
    const kit = await store.create(input('x'.repeat(60)))
    expect((await store.duplicate(kit.id)).name).toHaveLength(60)
  })

  it('moves a deleted kit to the trash', async () => {
    const kit = await store.create(input())
    await store.remove(kit.id)
    expect(await store.list()).toEqual([])
    expect(await readdir(join(dir, 'trash'))).toHaveLength(1)
    await expect(store.remove(kit.id)).rejects.toThrow(/not found/i)
  })

  it('skips a folder with an invalid kit.json, logs why and never crashes', async () => {
    const good = await store.create(input())
    const bad = join(dir, 'brand-kits', crypto.randomUUID())
    await mkdir(bad, { recursive: true })
    await writeFile(join(bad, 'kit.json'), '{ not json')
    const alsoBad = join(dir, 'brand-kits', crypto.randomUUID())
    await mkdir(alsoBad, { recursive: true })
    await writeFile(join(alsoBad, 'kit.json'), JSON.stringify({ name: 1 }))
    expect((await store.list()).map((k) => k.id)).toEqual([good.id])
    expect(skipped).toHaveLength(2)
  })

  it('caps the number of kits at 50', async () => {
    for (let i = 0; i < 50; i++) await store.create(input(`K${String(i)}`))
    await expect(store.create(input('One more'))).rejects.toThrow(/50/)
  })

  it('writes atomically (no temp file is left behind)', async () => {
    const kit = await store.create(input())
    expect(await readdir(join(dir, 'brand-kits', kit.id))).toEqual(['kit.json'])
  })

  it('ignores ids that are not uuids so a path cannot escape', async () => {
    expect(await store.get('../x')).toBeUndefined()
  })
})
