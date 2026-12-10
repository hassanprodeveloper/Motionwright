import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createBrandAssets } from '../brand/assets'
import { createBrandService } from '../brand/service'
import { createBrandStore } from '../brand/store'
import type { BrandStore } from '../brand/store'
import { createBrandSessionService } from './service'
import type { BrandSessionService } from './service'
import { createBrandSessionStore } from './store'
import type { BrandSessionStore } from './store'
import { useFont } from './tools-font'

const INTER = readFileSync(new URL('./fixtures/inter-var.woff2', import.meta.url))
const FULL = {
  name: 'Acme',
  colors: {
    primary: '#112233',
    secondary: '#223344',
    accent: '#ff5500',
    background: '#ffffff',
    text: '#000000',
  },
}
let base: string
let kits: BrandStore
let store: BrandSessionStore
let svc: BrandSessionService
beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), 'mw-bsf-'))
  kits = createBrandStore({ root: join(base, 'kits'), trashRoot: join(base, 'trash') })
  store = createBrandSessionStore({ root: join(base, 'sessions'), trashRoot: join(base, 'trash') })
  let picked: string | undefined
  const assets = createBrandAssets({ store: kits, pickFile: async () => picked })
  const brand = createBrandService({ store: kits, assets, dependents: [] })
  svc = createBrandSessionService({
    store,
    brand,
    pickLogo: async () => undefined,
    importLogo: async () => null,
    importFont: async (kitId, role, path) => {
      picked = path
      return assets.importAsset(kitId, role)
    },
  })
})
afterEach(() => rm(base, { recursive: true, force: true }))

async function draftWithFont(role: 'heading' | 'body' | 'both') {
  const { id } = await svc.create(null)
  const view = await svc.addFont(id, 'Inter.woff2', INTER)
  const cid = view.candidates.find((c) => c.kind === 'font')?.id ?? ''
  await svc.edit(id, { ...FULL, fonts: { heading: 'Georgia', body: 'Georgia' } })
  await useFont({ id, store }, { candidateId: cid, role })
  return id
}

/** The draft turns into a kit by itself once it is complete (auto-save on the next read). */
const saved = async (id: string) => {
  const kit = (await svc.draft(id)).kit
  if (!kit) throw new Error('not saved')
  return kit
}

describe('saving a draft with an own font', () => {
  it('"both" copies the one file into the kit for the heading and the body', async () => {
    const kit = await saved(await draftWithFont('both'))
    expect(kit.fonts).toEqual({
      heading: { family: 'Inter', asset: 'heading.woff2' },
      body: { family: 'Inter', asset: 'body.woff2' },
    })
    for (const f of ['heading.woff2', 'body.woff2'])
      expect((await readFile(join(kits.assetsDir(kit.id), f))).equals(INTER)).toBe(true)
  })
  it('a single role stores one file and leaves the other role a plain family name', async () => {
    const kit = await saved(await draftWithFont('body'))
    expect(kit.fonts.body).toEqual({ family: 'Inter', asset: 'body.woff2' })
    expect(kit.fonts.heading).toEqual({ family: 'Georgia' })
  })
  it('a font whose role was typed over in the panel is not stored', async () => {
    const id = await draftWithFont('heading')
    await svc.edit(id, { fonts: { heading: 'Lora' } })
    const kit = await saved(id)
    expect(kit.fonts.heading).toEqual({ family: 'Lora' })
  })
})
