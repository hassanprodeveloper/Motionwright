import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Collection } from '@shared/collection'
import { collectionsContract } from '@shared/ipc/contract-collections'
import { createCollectionStore } from '../../collections/store'
import { createGenerationStore } from '../../generations/store'
import { collectionHandlers } from './collections'
import { generationHandlers } from './generations'

const base = {
  name: 'Shorts',
  destination: 'youtube-short',
  brandKitId: null,
  designBrief: null,
} as const

const setup = async () => {
  const dir = await mkdtemp(join(tmpdir(), 'mw-ch-'))
  const generations = createGenerationStore(join(dir, 'generations'))
  const store = createCollectionStore({
    root: join(dir, 'collections'),
    trashRoot: join(dir, 'trash'),
  })
  const inherited: string[] = []
  const gen = generationHandlers(generations, undefined, {
    get: store.get,
    inherit: async (id: string, c: Collection) => {
      inherited.push(`${id}:${c.name}`)
      return []
    },
  })
  return { generations, store, gen, inherited }
}

describe('generations:create inside a collection', () => {
  it('stores the collection id on the generation and inherits', async () => {
    const { store, gen, inherited } = await setup()
    const c = await store.create(base)
    const g = await gen['generations:create']({
      kind: 'video',
      destination: 'youtube-short',
      collectionId: c.id,
    })
    expect(g.collectionId).toBe(c.id)
    expect(inherited).toEqual([`${g.id}:Shorts`])
  })

  it('refuses another destination or a missing collection before creating anything', async () => {
    const { generations, store, gen } = await setup()
    const c = await store.create(base)
    await expect(
      gen['generations:create']({
        kind: 'video',
        destination: 'youtube-video',
        collectionId: c.id,
      }),
    ).rejects.toThrow(/same destination/)
    await expect(
      gen['generations:create']({
        kind: 'video',
        destination: 'youtube-short',
        collectionId: '5f2b8c1e-4d5a-4e6f-8a7b-9c0d1e2f3a4b',
      }),
    ).rejects.toThrow(/not found/)
    expect(await generations.list()).toEqual([])
  })
})

describe('collection handlers', () => {
  it('answer every channel in the contract shape', async () => {
    const calls: string[] = []
    const summary = {
      ...base,
      id: '5f2b8c1e-4d5a-4e6f-8a7b-9c0d1e2f3a4b',
      createdAt: 'a',
      updatedAt: 'a',
      itemCount: 0,
      coverThumbnails: [],
      brandKitName: null,
      destinationLabel: 'YouTube Short',
    }
    const trash = { collectionTrashId: 't', itemTrashIds: [], keptItemIds: [] }
    const h = collectionHandlers({
      list: async () => [summary],
      get: async () => null,
      create: async () => summary,
      update: async () => summary,
      remove: async (_id, items) => {
        calls.push(`remove:${items}`)
        return trash
      },
      restore: async () => {
        calls.push('restore')
      },
      move: async (g, c) => {
        calls.push(`move:${g.slice(-1)}:${String(c)}`)
      },
    })
    const id = summary.id
    expect(await h['collections:list']()).toEqual([summary])
    expect(await h['collections:get']({ id })).toBeNull()
    await h['collections:delete']({ id, items: 'trash' })
    await h['collections:restore'](trash)
    await h['collections:move']({ generationId: id, collectionId: null })
    expect(calls).toEqual(['remove:trash', 'restore', 'move:b:null'])
    for (const name of Object.keys(collectionsContract)) expect(h).toHaveProperty([name])
  })
})
