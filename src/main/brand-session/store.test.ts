import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createGenerationStore } from '../generations/store'
import { createBrandSessionStore } from './store'
import type { BrandSessionStore } from './store'

let base: string
let store: BrandSessionStore
beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), 'mw-bs-'))
  store = createBrandSessionStore({
    root: join(base, 'brand-sessions'),
    trashRoot: join(base, 'trash'),
  })
})
afterEach(() => rm(base, { recursive: true, force: true }))

const KIT = '5b0f6d3e-8c1a-4f0e-9a52-2d8a7c1e4b90'

describe('brand session store', () => {
  it('creates a session folder with its files, outside generations/', async () => {
    const s = await store.create({ kitId: null })
    expect(s.status).toBe('open')
    expect(await readdir(store.folder(s.id))).toEqual(
      expect.arrayContaining(['session.json', 'chat.ndjson', 'draft.json', 'candidates']),
    )
    expect(store.folder(s.id)).toContain('brand-sessions')
    expect(store.folder(s.id)).not.toContain('generations')
  })
  it('never shows in the generations list or its storage', async () => {
    await store.create({ kitId: null })
    const generations = createGenerationStore(join(base, 'generations'), join(base, 'trash'))
    expect(await generations.list()).toEqual([])
    expect(await readdir(base)).not.toContain('generations')
  })
  it('lists open sessions, newest change first, and allows at most 10', async () => {
    const ids: string[] = []
    for (let i = 0; i < 10; i++) ids.push((await store.create({ kitId: null })).id)
    expect((await store.list()).length).toBe(10)
    await expect(store.create({ kitId: null })).rejects.toThrow(/finish or discard/i)
    await store.close(ids[0] ?? '', 'discarded')
    expect((await store.list()).length).toBe(9)
    await expect(store.create({ kitId: KIT })).resolves.toMatchObject({ kitId: KIT })
  })
  it('discard moves the folder to the global trash', async () => {
    const s = await store.create({ kitId: null })
    await store.close(s.id, 'discarded')
    expect(await store.get(s.id)).toBeUndefined()
    expect((await readdir(join(base, 'trash'))).some((n) => n.includes(s.id))).toBe(true)
  })
  it('keeps the draft, swatches and site cues, written whole or not at all', async () => {
    const s = await store.create({ kitId: null })
    expect(await store.readDraft(s.id)).toEqual({ colors: {}, fonts: {}, sources: {} })
    await store.writeDraft(s.id, {
      colors: { primary: '#112233' },
      fonts: {},
      sources: { 'colors.primary': 'logo' },
    })
    expect((await store.readDraft(s.id)).colors.primary).toBe('#112233')
    expect(await readdir(store.folder(s.id))).not.toContain('draft.json.tmp')
    expect(await store.readSwatches(s.id)).toEqual([])
    expect(await store.readSite(s.id)).toBeNull()
  })
  it('stores candidates and only serves files it knows', async () => {
    const s = await store.create({ kitId: null })
    const c = await store.addCandidate(s.id, {
      kind: 'upload',
      ext: 'png',
      bytes: new Uint8Array([1, 2, 3]),
    })
    expect((await store.candidates(s.id)).map((x) => x.id)).toEqual([c.id])
    expect(c.previewUrl).toBe(`app-media://brand-session/${s.id}/${c.file}`)
    expect(await store.candidatePath(s.id, c.id)).toBe(
      join(store.folder(s.id), 'candidates', c.file),
    )
    expect(await store.candidatePath(s.id, '../../x')).toBeUndefined()
  })
  it('appends and reads chat entries like a generation chat', async () => {
    const s = await store.create({ kitId: null })
    await store.appendChat(s.id, {
      op: 'add',
      block: { type: 'text', id: 'a', role: 'user', text: 'hi' },
    })
    await store.appendChat(s.id, { op: 'patch', id: 'a', patch: { text: 'hello' } })
    expect(await store.readChat(s.id)).toEqual([
      { type: 'text', id: 'a', role: 'user', text: 'hello' },
    ])
  })
})
