import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createGenerationStore } from './store'
import type { GenerationStore } from './store'

const cid = '3f2b8c1e-4d5a-4e6f-8a7b-9c0d1e2f3a4b'
let root: string
let store: GenerationStore
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'mw-gen-'))
  store = createGenerationStore(root)
})

describe('generation store, collection field', () => {
  it('creates inside a collection and writes the field to generation.json', async () => {
    const g = await store.create({
      kind: 'video',
      destination: 'youtube-short',
      title: 'T',
      collectionId: cid,
    })
    expect(g.collectionId).toBe(cid)
    const json = JSON.parse(await readFile(join(root, g.id, 'generation.json'), 'utf8'))
    expect(json.collectionId).toBe(cid)
  })

  it('creates a one-off without the field', async () => {
    const g = await store.create({ kind: 'video', destination: 'youtube-short', title: 'T' })
    expect('collectionId' in g).toBe(false)
  })

  it('sets and clears the collection, keeping everything else', async () => {
    const g = await store.create({ kind: 'video', destination: 'youtube-short', title: 'T' })
    const set = await store.setCollection(g.id, cid)
    expect(set).toMatchObject({ id: g.id, title: 'T', collectionId: cid })
    const cleared = await store.setCollection(g.id, undefined)
    expect('collectionId' in cleared).toBe(false)
    expect((await store.get(g.id))?.title).toBe('T')
  })

  it('refuses a missing generation', async () => {
    await expect(store.setCollection(cid, cid)).rejects.toThrow(/does not exist/)
  })
})
