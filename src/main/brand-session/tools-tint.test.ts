import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { toolsForScope } from '@shared/agent-tools'
import type { MessageBlock } from '@shared/blocks'
import { createBrandTools } from './tools'
import { createBrandSessionStore } from './store'
import type { BrandSessionStore } from './store'

let base: string
let store: BrandSessionStore
beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), 'mw-tint-'))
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

describe('tint_scale', () => {
  it('is a brand kit tool only, refused in a generation', () => {
    expect(toolsForScope('brand-kit')).toContain('tint_scale')
    expect(toolsForScope('generation')).not.toContain('tint_scale')
  })

  it('shows a palette option with the shades and saves nothing', async () => {
    const { id, tools, blocks } = await setup(['Our blue is #2563eb'])
    expect(await tools.call('tint_scale', { color: '#2563eb' })).toMatchObject({ ok: true })
    const card = blocks[0]
    if (card?.type !== 'palette-options') throw new Error('expected a palette card')
    expect(card.palettes).toHaveLength(1)
    expect(card.palettes[0]!.reason).toMatch(/50 #/)
    expect((await store.readPalettes(id)).map((p) => p.id)).toEqual([card.palettes[0]!.id])
    expect((await store.readDraft(id)).colors).toEqual({})
  })

  it('takes a colour that is already in the draft', async () => {
    const { id, tools, blocks } = await setup(['#2563eb'])
    await tools.call('propose_kit', { patch: { colors: { primary: '#2563eb' } } })
    expect(await tools.call('tint_scale', { color: '#2563eb', appearance: 'dark' })).toMatchObject({
      ok: true,
    })
    expect(blocks.some((b) => b.type === 'palette-options')).toBe(true)
    expect((await store.readDraft(id)).colors.primary).toBe('#2563eb')
  })

  it('refuses a colour nobody gave', async () => {
    const { tools, blocks } = await setup()
    expect(await tools.call('tint_scale', { color: '#2563eb' })).toMatchObject({
      ok: false,
      error: expect.stringContaining('#2563eb'),
    })
    expect(blocks).toEqual([])
  })
})
