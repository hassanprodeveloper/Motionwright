import { readFileSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Mock } from 'vitest'
import { createBrandAssets } from '../brand/assets'
import { brandBlock } from '../brand/context'
import { createBrandService } from '../brand/service'
import { snapshotKit } from '../brand/snapshot'
import { createBrandStore } from '../brand/store'
import type { BrandStore } from '../brand/store'
import { createFontGate } from '../fonts/gate'
import { createSessionFonts } from '../fonts/session-fonts'
import { createSystemFonts } from '../fonts/system-fonts'
import { createFontActions } from './service-fonts'
import { useFont } from './tools-font'
import { createBrandSessionService } from './service'
import type { BrandSessionService } from './service'
import { createBrandSessionStore } from './store'
import type { BrandSessionStore } from './store'

const INTER = readFileSync(new URL('./fixtures/inter-var.woff2', import.meta.url))
const WOFF2 = Buffer.concat([Buffer.from('wOF2'), Buffer.from('FONTBYTES')])
const COLOURS = {
  primary: '#112233',
  secondary: '#223344',
  accent: '#ff5500',
  background: '#ffffff',
  text: '#000000',
}

let base: string
let kits: BrandStore
let store: BrandSessionStore
let svc: BrandSessionService
let picked: string | undefined
let gate: ReturnType<typeof createFontGate>
let fetchBytes: Mock<(url: string) => Promise<Buffer>>

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), 'mw-svf-'))
  kits = createBrandStore({ root: join(base, 'kits'), trashRoot: join(base, 'trash') })
  store = createBrandSessionStore({ root: join(base, 's'), trashRoot: join(base, 'trash') })
  picked = undefined
  fetchBytes = vi.fn<(url: string) => Promise<Buffer>>().mockResolvedValue(WOFF2)
  const assets = createBrandAssets({ store: kits, pickFile: async () => picked })
  const files = createSessionFonts(store.folder)
  const inspect = () => ({ family: 'Lora', hasGlyph: () => true })
  gate = createFontGate({
    system: createSystemFonts(async () => ['Arial']),
    store: files,
    fetchBytes,
    inspect,
  })
  const via = async (kitId: string, role: 'heading' | 'body', path: string) => {
    picked = path
    return assets.importAsset(kitId, `${role}-font`)
  }
  svc = createBrandSessionService({
    store,
    brand: createBrandService({ store: kits, assets, dependents: [] }),
    importLogo: async () => null,
    pickLogo: async () => undefined,
    fonts: createFontActions({
      store,
      gate,
      files,
      pick: async () => picked,
      importFont: via,
      clearFont: (kitId, role) => assets.clearAsset(kitId, `${role}-font`),
      readKitFont: async (kit, role) => {
        const f = kit.fonts[role].asset
        return f ? readFile(join(kits.assetsDir(kit.id), f)) : undefined
      },
    }),
  })
})
afterEach(() => rm(base, { recursive: true, force: true }))

const base2 = { name: 'Acme', colors: COLOURS }

describe('brand session fonts (spec 048, task 7)', () => {
  it('refuses an unusable family, keeps the draft, and says how to fix it', async () => {
    const { id } = await svc.create(null)
    const out = await svc.useFont(id, 'heading', 'Zapfino Deluxe')
    expect(out.check.state).toBe('unusable')
    expect(out.check.message).toContain('Install it, then press Refresh, or add the font file.')
    expect(out.view.draft.fonts.heading).toBeUndefined()
    await expect(svc.edit(id, { fonts: { body: 'Zapfino Deluxe' } })).rejects.toThrow(
      /not installed/,
    )
  })

  it('accepts an installed family and reports it in the view', async () => {
    const { id } = await svc.create(null)
    const out = await svc.useFont(id, 'body', 'arial')
    expect(out.check.state).toBe('installed')
    expect(out.view.draft.fonts.body).toBe('arial')
    expect(out.view.fontChecks?.body).toMatchObject({ state: 'installed' })
  })

  it('an own file is stored, chosen, and shown as "your file"', async () => {
    const { id } = await svc.create(null)
    const file = join(base, 'x.woff2')
    await writeFile(file, INTER)
    picked = file
    const out = await svc.addFontFile(id, 'heading')
    expect(out?.check).toMatchObject({ family: 'Inter', state: 'embedded', origin: 'upload' })
    expect(out?.view.draft.fonts.heading).toBe('Inter')
    expect(out?.view.candidates.some((c) => c.kind === 'font')).toBe(true)
  })

  it('a cancelled file dialog changes nothing', async () => {
    const { id } = await svc.create(null)
    expect(await svc.addFontFile(id, 'heading')).toBeNull()
  })

  it('saves a catalogue font into the kit, so the video loads it with @font-face from the brand folder', async () => {
    const { id } = await svc.create(null)
    await svc.edit(id, base2)
    await svc.useFont(id, 'body', 'Arial')
    const used = await svc.useFont(id, 'heading', 'Lora')
    expect(used.check).toMatchObject({ state: 'embedded', origin: 'catalogue' })
    const view = await svc.draft(id)
    const kit = view.kit
    expect(kit?.fonts.heading).toEqual({ family: 'Lora', asset: 'heading.woff2' })
    expect(kit?.fonts.body.asset).toBeUndefined()
    if (!kit) throw new Error('no kit')
    // The render path: the context names the file, and the snapshot puts it next to the composition.
    expect(brandBlock(kit)).toContain('heading "Lora" (file brand/fonts/heading.woff2)')
    expect(brandBlock(kit)).toContain('body "Arial" (system font)')
    const generation = join(base, 'generation')
    await mkdir(join(generation, 'composition'), { recursive: true })
    await snapshotKit(generation, kit, kits.assetsDir(kit.id))
    expect(await readFile(join(generation, 'composition/brand/fonts/heading.woff2'))).toEqual(WOFF2)
  })

  it('switching to an installed family removes the file from the kit', async () => {
    const { id } = await svc.create(null)
    await svc.edit(id, base2)
    await svc.useFont(id, 'body', 'Arial')
    await svc.useFont(id, 'heading', 'Lora')
    await svc.draft(id)
    await svc.useFont(id, 'heading', 'Arial')
    const kit = (await svc.draft(id)).kit
    expect(kit?.fonts.heading).toEqual({ family: 'Arial' })
  })

  it("an improve session keeps the kit font file as the user's own file", async () => {
    const { id } = await svc.create(null)
    await svc.edit(id, base2)
    await svc.useFont(id, 'body', 'Arial')
    await svc.useFont(id, 'heading', 'Lora')
    const kit = (await svc.draft(id)).kit
    if (!kit) throw new Error('no kit')
    const again = await svc.create(kit.id)
    const view = await svc.draft(again.id)
    expect(view.fontChecks?.heading).toMatchObject({ state: 'embedded', origin: 'upload' })
    expect(view.kit?.fonts.heading.asset).toBe('heading.woff2')
  })

  it('a font added in the chat is kept for both roles and saved into the kit once', async () => {
    const { id } = await svc.create(null)
    await svc.edit(id, { ...base2, fonts: { heading: 'Arial', body: 'Arial' } })
    const added = await svc.addFont(id, 'Inter.woff2', INTER)
    const cid = added.candidates.find((c) => c.kind === 'font')?.id ?? ''
    const out = await useFont({ id, store, fonts: gate }, { candidateId: cid, role: 'both' })
    expect(out.ok).toBe(true)
    const kit = (await svc.draft(id)).kit
    expect(kit?.fonts).toEqual({
      heading: { family: 'Inter', asset: 'heading.woff2' },
      body: { family: 'Inter', asset: 'body.woff2' },
    })
    expect((await readFile(join(kits.assetsDir(kit?.id ?? ''), 'body.woff2'))).equals(INTER)).toBe(
      true,
    )
  })
})
