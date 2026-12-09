import { mkdtemp, readFile, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createGenerationStore } from './store'
import type { GenerationStore } from './store'

let base: string
let store: GenerationStore
beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), 'mw-gen-trash-'))
  store = createGenerationStore(join(base, 'generations'))
})
const make = (title = 'A') => store.create({ kind: 'video', destination: 'ad', title })

describe('generation store rename', () => {
  it('changes the title on disk and in the list', async () => {
    const g = await make()
    const renamed = await store.rename(g.id, '  New name ')
    expect(renamed.title).toBe('New name')
    expect((await store.get(g.id))?.title).toBe('New name')
    expect((await store.list())[0]?.title).toBe('New name')
  })

  it('keeps the session id and rejects an empty or too long title', async () => {
    const g = await make()
    await store.saveSessionId(g.id, 'sess')
    expect((await store.rename(g.id, 'B')).sessionId).toBe('sess')
    await expect(store.rename(g.id, '   ')).rejects.toThrow()
    await expect(store.rename(g.id, 'x'.repeat(81))).rejects.toThrow()
  })

  it('fails for a generation that does not exist', async () => {
    await expect(store.rename('00000000-0000-4000-8000-000000000000', 'B')).rejects.toThrow()
  })
})

describe('generation store trash', () => {
  it('moves the whole folder to <data>/trash/<id>-<timestamp>', async () => {
    const g = await make()
    const trashId = await store.moveToTrash(g.id)
    expect(trashId.startsWith(`${g.id}-`)).toBe(true)
    expect(await readdir(join(base, 'trash'))).toEqual([trashId])
    expect(await readFile(join(base, 'trash', trashId, 'generation.json'), 'utf8')).toContain(g.id)
    expect(await store.get(g.id)).toBeUndefined()
    expect(await store.list()).toEqual([])
  })

  it('restores it, with its files and title', async () => {
    const g = await make('Keep me')
    await store.appendDecision(g.id, 'a choice')
    const trashId = await store.moveToTrash(g.id)
    const back = await store.restoreFromTrash(trashId)
    expect(back).toMatchObject({ id: g.id, title: 'Keep me' })
    expect(await store.readDecisions(g.id)).toEqual(['a choice'])
    expect(await readdir(join(base, 'trash'))).toEqual([])
  })

  it('refuses to restore over an existing folder or a missing or malformed trash id', async () => {
    const g = await make()
    const trashId = await store.moveToTrash(g.id)
    await store.restoreFromTrash(trashId)
    const again = await store.moveToTrash(g.id)
    await store.create({ kind: 'video', destination: 'ad', title: 'x' })
    await expect(store.restoreFromTrash(`${g.id}-nope`)).rejects.toThrow()
    await expect(store.restoreFromTrash('../escape')).rejects.toThrow()
    expect(await store.restoreFromTrash(again)).toMatchObject({ id: g.id })
    const second = await store.moveToTrash(g.id)
    await mkdirOver(g.id)
    await expect(store.restoreFromTrash(second)).rejects.toThrow()
  })

  it('refuses to trash something that does not exist', async () => {
    await expect(store.moveToTrash('00000000-0000-4000-8000-000000000000')).rejects.toThrow()
  })

  async function mkdirOver(id: string) {
    const { mkdir } = await import('node:fs/promises')
    await mkdir(store.folder(id), { recursive: true })
  }
})
