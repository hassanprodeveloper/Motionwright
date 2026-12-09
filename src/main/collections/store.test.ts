import { mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MAX_COLLECTIONS } from '@shared/collection'
import type { CollectionInput } from '@shared/collection'
import { createCollectionStore } from './store'
import type { CollectionStore } from './store'

const input = (name = 'Shorts'): CollectionInput => ({
  name,
  destination: 'youtube-short',
  brandKitId: null,
  designBrief: null,
})

let dir: string
let store: CollectionStore
const skipped: string[] = []

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-coll-'))
  skipped.length = 0
  store = createCollectionStore({
    root: join(dir, 'collections'),
    trashRoot: join(dir, 'trash'),
    onSkip: (r) => skipped.push(r),
  })
})

describe('collection store', () => {
  it('creates a plain json file and reads it back', async () => {
    expect(await store.list()).toEqual([])
    const c = await store.create(input())
    const json = JSON.parse(await readFile(join(dir, 'collections', `${c.id}.json`), 'utf8'))
    expect(json.name).toBe('Shorts')
    expect(await store.get(c.id)).toEqual(c)
    expect(await readdir(join(dir, 'collections'))).toEqual([`${c.id}.json`])
  })

  it('lists newest updated first and update bumps the time', async () => {
    const a = await store.create(input('A'))
    await new Promise((r) => setTimeout(r, 5))
    const b = await store.create(input('B'))
    expect((await store.list()).map((c) => c.id)).toEqual([b.id, a.id])
    await new Promise((r) => setTimeout(r, 5))
    const a2 = await store.update(a.id, { ...input('A2'), brandKitId: 'kit' })
    expect(a2).toMatchObject({ name: 'A2', brandKitId: 'kit', createdAt: a.createdAt })
    expect((await store.list())[0]?.id).toBe(a.id)
  })

  it('refuses a bad name and an update of a missing collection', async () => {
    await expect(store.create(input(' '))).rejects.toThrow()
    await expect(store.update('3f2b8c1e-4d5a-4e6f-8a7b-9c0d1e2f3a4b', input())).rejects.toThrow(
      /not found/,
    )
  })

  it('stops at the collection limit', async () => {
    for (let i = 0; i < MAX_COLLECTIONS; i++) await store.create(input(`C${String(i)}`))
    await expect(store.create(input('one more'))).rejects.toThrow(/at most 50/)
  })

  it('skips an invalid file with a reason and never crashes', async () => {
    const ok = await store.create(input())
    await writeFile(join(dir, 'collections', 'broken.json'), '{nope')
    await writeFile(join(dir, 'collections', 'wrong.json'), JSON.stringify({ name: 1 }))
    expect((await store.list()).map((c) => c.id)).toEqual([ok.id])
    expect(skipped).toHaveLength(2)
  })

  it('moves a deleted collection to the trash and restores it', async () => {
    const c = await store.create(input())
    const trashId = await store.remove(c.id)
    expect(await store.get(c.id)).toBeUndefined()
    expect(trashId).toMatch(new RegExp(`^collection-${c.id}-\\d+$`))
    await store.restore(trashId)
    expect(await store.get(c.id)).toEqual(c)
    await expect(store.restore(trashId)).rejects.toThrow(/no longer in the trash/)
  })

  it('clears a deleted brand kit from the collections that use it', async () => {
    const a = await store.create({ ...input('A'), brandKitId: 'kit' })
    const b = await store.create({ ...input('B'), brandKitId: 'other' })
    expect(await store.clearKit('kit')).toEqual([a.name])
    expect((await store.get(a.id))?.brandKitId).toBeNull()
    expect((await store.get(b.id))?.brandKitId).toBe('other')
  })

  it('names the collections that use a kit', async () => {
    await store.create({ ...input('A'), brandKitId: 'kit' })
    await store.create(input('B'))
    expect(await store.usingKit('kit')).toEqual(['A'])
  })
})
