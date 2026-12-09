import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import type { BrandKit } from '@shared/brand'
import type { SiteCues } from '@shared/brand-session'
import type { BrandWiring } from '../brand/port'
import { input } from '../brand/test-kit'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { createToolHost } from './tools'

const cues: SiteCues = {
  siteName: 'Kine',
  host: 'kine.app',
  themeColor: '#d94f04',
  icons: [],
  fonts: [{ family: 'Space Grotesk', source: 'css', count: 3 }],
  colours: [{ hex: '#1c1c1e', count: 9 }],
}
let store: GenerationStore
let id: string
let drafts: BrandKit[]
let host: ReturnType<typeof createToolHost>

const forms = async () =>
  (await store.readChat(id)).filter(
    (b): b is Extract<MessageBlock, { type: 'form' }> => b.type === 'form',
  )
const say = (text: string) =>
  store.appendChat(id, {
    op: 'add',
    block: { type: 'text', id: crypto.randomUUID(), role: 'user', text },
  })

beforeEach(async () => {
  store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-bb-')))
  id = (await store.create({ kind: 'video', destination: 'ad', title: 'T' })).id
  drafts = []
  const brand: BrandWiring = {
    kits: async () => [],
    attach: async () => undefined,
    attachDraft: async (_g, k) => void drafts.push(k),
    createKit: async () => ({
      ...input(),
      id: crypto.randomUUID(),
      logo: null,
      createdAt: 'a',
      updatedAt: 'b',
    }),
  }
  host = createToolHost({
    generationId: id,
    store,
    brand,
    emit: (block) => store.appendChat(id, { op: 'add', block }),
    patch: async (blockId, p) => store.appendChat(id, { op: 'patch', id: blockId, patch: p }),
  })
})

describe('ask_brand_basics defaults (spec 024)', () => {
  it('prefills fields from what a site read returned and keeps the note', async () => {
    await writeFile(join(store.folder(id), 'site-brand.json'), JSON.stringify(cues))
    const r = await host.call('ask_brand_basics', {
      defaults: { primary: '#d94f04', headingFont: 'Space Grotesk' },
      note: 'From kine.app, medium confidence',
    })
    expect(r.ok).toBe(true)
    const [form] = await forms()
    expect(form?.note).toContain('kine.app')
    const field = (n: string) => form?.fields.find((f) => f.name === n)
    expect(field('primary')).toMatchObject({ defaultValue: '#d94f04' })
    expect(field('accent')).not.toHaveProperty('defaultValue')
  })

  it('refuses a colour or font nobody gave, and shows nothing', async () => {
    const r = await host.call('ask_brand_basics', {
      defaults: { primary: '#123456', bodyFont: 'Lato' },
    })
    expect(r).toMatchObject({ ok: false, error: expect.stringContaining('Never invent') })
    expect(await forms()).toHaveLength(0)
  })

  it('accepts what the user wrote in chat, and greys', async () => {
    await say('our colours are #ff0000 and Lato')
    const r = await host.call('ask_brand_basics', {
      defaults: { primary: '#ff0000', accent: '#808080', bodyFont: 'lato' },
    })
    expect(r.ok).toBe(true)
  })

  it('does not stack forms: a second one needs defaults and replaces the first', async () => {
    await host.call('ask_brand_basics', {})
    expect((await host.call('ask_brand_basics', {})).ok).toBe(false)
    await say('#ff0000')
    expect((await host.call('ask_brand_basics', { defaults: { primary: '#ff0000' } })).ok).toBe(
      true,
    )
    const all = await forms()
    expect(all).toHaveLength(2)
    expect((await store.readChat(id)).length).toBeGreaterThan(2)
  })
})

describe('apply_brand (spec 024)', () => {
  it('applies values the user typed and marks the open form superseded', async () => {
    await host.call('ask_brand_basics', {})
    await say('main #112233, accent #ff5500, heading Inter')
    const r = await host.call('apply_brand', {
      values: { primary: '#112233', accent: '#ff5500', headingFont: 'Inter' },
    })
    expect(r.ok).toBe(true)
    expect(drafts[0]?.colors.primary).toBe('#112233')
    const rows = (await store.readChat(id)).filter((b) => b.type === 'form')
    expect(rows[0]).toMatchObject({ superseded: true })
  })

  it('refuses invented values and asks for the rest through the form', async () => {
    const bad = await host.call('apply_brand', {
      values: { primary: '#112233', accent: '#ff5500' },
    })
    expect(bad).toMatchObject({ ok: false })
    expect(drafts).toHaveLength(0)
    await say('#112233')
    const half = await host.call('apply_brand', { values: { primary: '#112233' } })
    expect(half).toMatchObject({ ok: false, error: expect.stringContaining('ask_brand_basics') })
  })

  it('stops ask_brand_basics once a kit is attached', async () => {
    await say('#112233 #ff5500')
    await host.call('apply_brand', { values: { primary: '#112233', accent: '#ff5500' } })
    await writeFile(join(store.folder(id), 'brand.json'), JSON.stringify({ ...drafts[0] }))
    expect(await host.call('ask_brand_basics', {})).toMatchObject({
      ok: false,
      error: expect.stringContaining('already attached'),
    })
  })
})

describe('read_site_brand in a generation', () => {
  it('says it is not available without a reader', async () => {
    expect(await host.call('read_site_brand', { url: 'https://kine.app' })).toMatchObject({
      ok: false,
    })
  })

  it('runs the injected site reader', async () => {
    const h = createToolHost({
      generationId: id,
      store,
      emit: async () => undefined,
      siteBrand: async (url) => ({ ok: true, message: `cues of ${url}` }),
    })
    expect(await h.call('read_site_brand', { url: 'https://kine.app' })).toEqual({
      ok: true,
      message: 'cues of https://kine.app',
    })
  })
})
