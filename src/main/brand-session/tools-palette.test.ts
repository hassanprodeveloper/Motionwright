import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { toolsForScope } from '@shared/agent-tools'
import { createBrandApply } from './apply'
import { createBrandTools } from './tools'
import { createBrandSessionStore } from './store'
import type { BrandSessionStore } from './store'

let base: string
let store: BrandSessionStore
beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), 'mw-bp-'))
  store = createBrandSessionStore({ root: join(base, 's'), trashRoot: join(base, 't') })
})
afterEach(() => rm(base, { recursive: true, force: true }))

async function setup(userTexts: string[] = []) {
  const s = await store.create({ kitId: null })
  const blocks: MessageBlock[] = []
  const tools = createBrandTools({
    id: s.id,
    store,
    add: (b) => {
      blocks.push(b)
      return Promise.resolve()
    },
    patch: () => Promise.resolve(),
    isResearchOn: () => Promise.resolve(true),
    userTexts: () => Promise.resolve(userTexts),
    knownStyles: ['clean-corporate'],
    reader: { read: () => Promise.reject(new Error('no site')) },
    signal: new AbortController().signal,
  })
  return { id: s.id, tools, blocks }
}

describe('suggest_palette', () => {
  it('is a brand kit tool only, refused in a generation', () => {
    expect(toolsForScope('brand-kit')).toContain('suggest_palette')
    expect(toolsForScope('generation')).not.toContain('suggest_palette')
  })

  it('shows a palette-options card and stores the palettes by id', async () => {
    const { id, tools, blocks } = await setup(['Our blue is #2563eb'])
    const r = await tools.call('suggest_palette', { mode: 'seed', seed: ['#2563eb'] })
    expect(r).toMatchObject({ ok: true })
    const card = blocks[0]
    if (card?.type !== 'palette-options') throw new Error('expected a palette card')
    expect(card.palettes.length).toBeGreaterThan(0)
    const stored = await store.readPalettes(id)
    expect(stored.map((p) => p.id)).toEqual(card.palettes.map((p) => p.id))
    expect((await store.readDraft(id)).colors).toEqual({}) // the user picks; nothing is applied
  })

  it('refuses a seed that nobody gave (colours come from code or the user)', async () => {
    const { tools, blocks } = await setup()
    const r = await tools.call('suggest_palette', { mode: 'seed', seed: ['#2563eb'] })
    expect(r).toMatchObject({ ok: false, error: expect.stringContaining('#2563eb') })
    expect(blocks).toEqual([])
  })

  it('keeps a colour the user gave, and refuses a kept colour nobody gave', async () => {
    const { tools, blocks } = await setup(['keep my blue #2563eb'])
    expect(await tools.call('suggest_palette', { mode: 'keep', keep: ['#2563eb'] })).toMatchObject({
      ok: true,
    })
    const card = blocks[0]
    if (card?.type !== 'palette-options') throw new Error('expected a palette card')
    for (const p of card.palettes)
      expect(p.swatches.find((s) => s.role === 'primary')?.hex).toBe('#2563eb')
    expect(await tools.call('suggest_palette', { mode: 'keep', keep: ['#ff00aa'] })).toMatchObject({
      ok: false,
      error: expect.stringContaining('#ff00aa'),
    })
  })

  it('accepts colour names to avoid', async () => {
    const { tools } = await setup()
    expect(
      await tools.call('suggest_palette', { mode: 'industry', industry: 'bakery', avoid: ['red'] }),
    ).toMatchObject({ ok: expect.any(Boolean) })
  })

  it('returns a clear error for a mode that is not available yet', async () => {
    const { tools } = await setup()
    expect(await tools.call('suggest_palette', { mode: 'mood' })).toMatchObject({
      ok: false,
      error: expect.stringMatching(/not available yet/),
    })
  })

  it('lets propose_kit use a colour of a generated palette', async () => {
    const { id, tools, blocks } = await setup(['#2563eb'])
    await tools.call('suggest_palette', { mode: 'harmony', seed: ['#2563eb'] })
    const card = blocks[0]
    if (card?.type !== 'palette-options') throw new Error('expected a palette card')
    const accent = card.palettes[0]!.swatches.find((s) => s.role === 'accent')!.hex
    expect(await tools.call('propose_kit', { patch: { colors: { accent } } })).toMatchObject({
      ok: true,
    })
    expect((await store.readDraft(id)).sources['colors.accent']).toBe('generated')
  })
})

describe('applying a palette card', () => {
  const run = async (paletteIndex: number, optionsId?: string) => {
    const { id, tools, blocks } = await setup(['#2563eb'])
    await tools.call('suggest_palette', { mode: 'seed', seed: ['#2563eb'] })
    const card = blocks[0]
    if (card?.type !== 'palette-options') throw new Error('expected a palette card')
    await store.writeDraft(id, {
      ...(await store.readDraft(id)),
      name: 'Acme',
      fonts: { heading: 'Geist', body: 'Inter' },
      tone: 'calm',
    })
    const patched: Record<string, unknown>[] = []
    // The readChat of the store has no card in this test: serve it through a thin wrapper.
    const wrapped = createBrandApply(
      { ...store, readChat: () => Promise.resolve(blocks) },
      () => Promise.resolve(),
      (_id, _block, fields) => {
        patched.push(fields)
        return Promise.resolve()
      },
    )
    const palette = card.palettes[paletteIndex]
    const ok = await wrapped(id, {
      kind: 'palette',
      optionsId: optionsId ?? card.id,
      paletteId: palette?.id ?? 'nope',
    })
    return { id, ok, palette, patched }
  }

  it('sets the five colours from the stored palette and leaves fonts, tone and name alone', async () => {
    const { id, ok, palette, patched } = await run(0)
    expect(ok).toBe(true)
    const draft = await store.readDraft(id)
    for (const s of palette!.swatches) expect(draft.colors[s.role]).toBe(s.hex)
    expect(draft.sources['colors.background']).toBe('generated')
    expect(draft.fonts).toEqual({ heading: 'Geist', body: 'Inter' })
    expect(draft.tone).toBe('calm')
    expect(draft.name).toBe('Acme')
    expect(patched).toEqual([{ chosen: palette!.id }])
  })

  it('refuses an unknown palette id or card id and changes nothing', async () => {
    const bad = await run(99)
    expect(bad.ok).toBe(false)
    expect((await store.readDraft(bad.id)).colors).toEqual({})
    const wrongCard = await run(0, 'other-card')
    expect(wrongCard.ok).toBe(false)
  })
})
