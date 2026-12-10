import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useFont } from './tools-font'
import { createBrandSessionStore } from './store'
import type { BrandSessionStore } from './store'

let base: string
let store: BrandSessionStore
beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), 'mw-uf-'))
  store = createBrandSessionStore({ root: join(base, 's'), trashRoot: join(base, 't') })
})
afterEach(() => rm(base, { recursive: true, force: true }))

async function withFont(family = 'Inter') {
  const s = await store.create({ kitId: null })
  const c = await store.addCandidate(s.id, {
    kind: 'font',
    ext: 'woff2',
    bytes: Buffer.from('x'),
    font: { family, category: 'sans-serif', variable: true },
  })
  return { id: s.id, cid: c.id }
}

describe('use_font', () => {
  it('writes the family and the file link into the draft for the chosen role', async () => {
    const { id, cid } = await withFont()
    const out = await useFont({ id, store }, { candidateId: cid, role: 'heading' })
    expect(out.ok).toBe(true)
    const d = await store.readDraft(id)
    expect(d.fonts).toEqual({ heading: 'Inter' })
    expect(d.fontFiles).toEqual({ heading: cid })
    expect(d.sources['fonts.heading']).toBe('user')
  })
  it('sets both roles from one file', async () => {
    const { id, cid } = await withFont()
    await useFont({ id, store }, { candidateId: cid, role: 'both' })
    const d = await store.readDraft(id)
    expect(d.fonts).toEqual({ heading: 'Inter', body: 'Inter' })
    expect(d.fontFiles).toEqual({ heading: cid, body: cid })
  })
  it('refuses an id that is not a font candidate of this session', async () => {
    const { id } = await withFont()
    const out = await useFont({ id, store }, { candidateId: 'nope', role: 'body' })
    expect(out.ok).toBe(false)
    expect((await store.readDraft(id)).fonts).toEqual({})
  })
})
