import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createBrandAssets } from '../brand/assets'
import { createBrandService } from '../brand/service'
import { createBrandStore } from '../brand/store'
import type { BrandStore } from '../brand/store'
import { input } from '../brand/test-kit'
import { createBrandSessionService } from './service'
import type { BrandSessionService } from './service'
import { createBrandSessionStore } from './store'
import type { BrandSessionStore } from './store'

const LOGO = new URL('./fixtures/logo.png', import.meta.url).pathname
let base: string
let kits: BrandStore
let store: BrandSessionStore
let picked: string | undefined
let svc: BrandSessionService
const brandSvc = (): ReturnType<typeof createBrandService> =>
  createBrandService({
    store: kits,
    assets: createBrandAssets({ store: kits, pickFile: async () => undefined }),
    dependents: [],
  })

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), 'mw-bss-'))
  kits = createBrandStore({ root: join(base, 'kits'), trashRoot: join(base, 'trash') })
  store = createBrandSessionStore({ root: join(base, 'sessions'), trashRoot: join(base, 'trash') })
  picked = undefined
  const assets = createBrandAssets({ store: kits, pickFile: async () => picked })
  svc = createBrandSessionService({
    store,
    brand: brandSvc(),
    importLogo: (id, path) => {
      picked = path
      return assets.importAsset(id, 'logo')
    },
    importFont: async () => null,
    pickLogo: async () => picked,
  })
})
afterEach(() => rm(base, { recursive: true, force: true }))

const FULL = {
  name: 'Acme',
  colors: {
    primary: '#112233',
    secondary: '#223344',
    accent: '#ff5500',
    background: '#ffffff',
    text: '#000000',
  },
  fonts: { heading: 'Inter', body: 'Georgia' },
}

describe('brand session service', () => {
  it('starts an improve session with the kit in its draft, marked as from the user', async () => {
    const kit = await brandSvc().create(input())
    const { id } = await svc.create(kit.id)
    const view = await svc.draft(id)
    expect(view.kit?.id).toBe(kit.id)
    expect(view.draft.name).toBe(kit.name)
    expect(view.draft.colors.primary).toBe(kit.colors.primary)
    expect(view.draft.sources['colors.primary']).toBe('user')
  })
  it('refuses to improve a kit that does not exist', async () => {
    await expect(svc.create('5b0f6d3e-8c1a-4f0e-9a52-2d8a7c1e4b90')).rejects.toThrow(/not found/)
  })
  it('lists drafts with a name', async () => {
    const { id } = await svc.create(null)
    expect(await svc.list()).toEqual([expect.objectContaining({ id, name: 'New brand kit' })])
  })
  it('stores an uploaded logo as a candidate and keeps the raster for analyze_logo', async () => {
    const { id } = await svc.create(null)
    expect(await svc.uploadLogo(id)).toBeNull()
    picked = LOGO
    const up = await svc.uploadLogo(id)
    expect(up?.previewUrl).toContain(`brand-session/${id}/`)
    expect(up?.dataUrl).toMatch(/^data:image\/png;base64,/)
    const png = new Uint8Array(await readFile(LOGO))
    const view = await svc.submitRaster(id, up?.candidateId ?? '', png)
    expect(view.candidates.length).toBe(1)
    expect(view.draft.logo).toBe(up?.candidateId)
    expect(await store.latestRaster(id)).toBeDefined()
  })
  it('refuses a raster over 512 KB and one for an unknown candidate', async () => {
    const { id } = await svc.create(null)
    await expect(svc.submitRaster(id, 'nope', new Uint8Array(10))).rejects.toThrow(/unknown/i)
    picked = LOGO
    const up = await svc.uploadLogo(id)
    await expect(
      svc.submitRaster(id, up?.candidateId ?? '', new Uint8Array(600 * 1024)),
    ).rejects.toThrow(/too large/)
  })
  it('a hand edit takes any valid hex and records the user as the source', async () => {
    const { id } = await svc.create(null)
    const view = await svc.edit(id, { name: 'Mine', colors: { primary: '#abcdef' } })
    expect(view.draft.colors.primary).toBe('#abcdef')
    expect(view.draft.sources).toMatchObject({ name: 'user', 'colors.primary': 'user' })
  })
  it('save is refused with plain reasons while the draft is invalid, and keeps the session', async () => {
    const { id } = await svc.create(null)
    await expect(svc.save(id)).rejects.toThrow(/Give the kit a name/)
    expect((await svc.list()).length).toBe(1)
  })
  it('save creates a kit with the chosen logo, then moves the session to the trash', async () => {
    const { id } = await svc.create(null)
    await svc.edit(id, FULL)
    picked = LOGO
    const up = await svc.uploadLogo(id)
    await svc.pickCandidate(id, up?.candidateId ?? null)
    const kit = await svc.save(id)
    expect(kit.name).toBe('Acme')
    expect(kit.logo?.file).toBe('logo.png')
    expect(await kits.get(kit.id)).toBeDefined()
    expect(await svc.list()).toEqual([])
    expect((await readdir(join(base, 'trash'))).some((n) => n.includes(id))).toBe(true)
  })
  it('save on an improve session changes the kit only then, keeping its logo and voice', async () => {
    const kit = await brandSvc().create(input())
    const { id } = await svc.create(kit.id)
    expect((await kits.get(kit.id))?.name).toBe(kit.name)
    await svc.edit(id, { name: 'Renamed' })
    expect((await kits.get(kit.id))?.name).toBe(kit.name)
    const saved = await svc.save(id)
    expect(saved.id).toBe(kit.id)
    expect(saved.name).toBe('Renamed')
    expect(saved.voice).toEqual(kit.voice)
  })
  it('discard moves the session to the trash and leaves the kit alone', async () => {
    const kit = await brandSvc().create(input())
    const { id } = await svc.create(kit.id)
    await svc.edit(id, { name: 'Changed' })
    await svc.discard(id)
    expect((await kits.get(kit.id))?.name).toBe(kit.name)
    expect(await store.get(id)).toBeUndefined()
  })
})
