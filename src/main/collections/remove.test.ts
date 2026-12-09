import { describe, expect, it } from 'vitest'
import type { Collection } from '@shared/collection'
import type { Generation } from '@shared/generation'
import { createRemover } from './remove'

const cid = '3f2b8c1e-4d5a-4e6f-8a7b-9c0d1e2f3a4b'
const gid = (n: number): string => `00000000-0000-4000-8000-00000000000${String(n)}`

type World = {
  gens: Map<string, Generation>
  trashedGens: Map<string, Generation>
  collections: Map<string, Collection>
  trashedCollections: Map<string, Collection>
}

function setup(opts: { busy?: string[]; failTrash?: string; failRestore?: string } = {}) {
  const w: World = {
    gens: new Map(
      [1, 2, 3].map((n) => [
        gid(n),
        {
          id: gid(n),
          title: `G${String(n)}`,
          kind: 'video',
          destination: 'youtube-short',
          createdAt: String(n),
          ...(n < 3 ? { collectionId: cid } : {}),
        } as Generation,
      ]),
    ),
    trashedGens: new Map(),
    collections: new Map([
      [
        cid,
        {
          id: cid,
          name: 'Shorts',
          destination: 'youtube-short',
          brandKitId: null,
          designBrief: null,
          createdAt: 'a',
          updatedAt: 'a',
        },
      ],
    ]),
    trashedCollections: new Map(),
  }
  const remover = createRemover({
    generations: {
      list: async () => [...w.gens.values()],
      setCollection: async (id, c) => {
        const g = w.gens.get(id) ?? w.trashedGens.get(id)!
        const next = { ...g, collectionId: c }
        if (!c) delete next.collectionId
        w.gens.set(id, next)
        return next
      },
      moveToTrash: async (id) => {
        if (id === opts.failTrash) throw new Error('disk full')
        w.trashedGens.set(id, w.gens.get(id)!)
        w.gens.delete(id)
        return `${id}-stamp`
      },
      restoreFromTrash: async (trashId) => {
        const id = trashId.slice(0, 36)
        if (id === opts.failRestore) throw new Error('cannot restore')
        const g = w.trashedGens.get(id)!
        w.gens.set(id, g)
        w.trashedGens.delete(id)
        return g
      },
    },
    collections: {
      get: async (id) => w.collections.get(id),
      remove: async (id) => {
        w.trashedCollections.set(`collection-${id}-1`, w.collections.get(id)!)
        w.collections.delete(id)
        return `collection-${id}-1`
      },
      restore: async (trashId) => {
        const c = w.trashedCollections.get(trashId)!
        w.collections.set(c.id, c)
        w.trashedCollections.delete(trashId)
      },
    },
    isBusy: (id) => (opts.busy ?? []).includes(id),
  })
  return { w, remover }
}

const inCollection = (w: World): string[] =>
  [...w.gens.values()]
    .filter((g) => g.collectionId === cid)
    .map((g) => g.id)
    .sort()

describe('delete a collection', () => {
  it('keeps the items as one-offs by default and undo puts them back', async () => {
    const { w, remover } = setup()
    const result = await remover.remove(cid, 'keep')
    expect(w.collections.size).toBe(0)
    expect(w.gens.size).toBe(3)
    expect(inCollection(w)).toEqual([])
    expect(result.keptItemIds).toEqual([gid(1), gid(2)])
    await remover.restore(result)
    expect(w.collections.has(cid)).toBe(true)
    expect(inCollection(w)).toEqual([gid(1), gid(2)])
  })

  it('trashes the items too and one undo restores everything together', async () => {
    const { w, remover } = setup()
    const result = await remover.remove(cid, 'trash')
    expect([...w.gens.keys()]).toEqual([gid(3)])
    expect(result.itemTrashIds).toHaveLength(2)
    await remover.restore(result)
    expect(w.gens.size).toBe(3)
    expect(inCollection(w)).toEqual([gid(1), gid(2)])
    expect(w.collections.has(cid)).toBe(true)
  })

  it('refuses to trash while an item is busy and changes nothing', async () => {
    const { w, remover } = setup({ busy: [gid(2)] })
    await expect(remover.remove(cid, 'trash')).rejects.toThrow(/Wait.*G2/s)
    expect(w.gens.size).toBe(3)
    expect(w.collections.has(cid)).toBe(true)
  })

  it('puts back what it moved when a trash fails half-way', async () => {
    const { w, remover } = setup({ failTrash: gid(2) })
    await expect(remover.remove(cid, 'trash')).rejects.toThrow(/G2.*Nothing was deleted/s)
    expect(w.gens.size).toBe(3)
    expect(inCollection(w)).toEqual([gid(1), gid(2)])
    expect(w.collections.has(cid)).toBe(true)
  })

  it('says what is still in the trash when the put-back also fails', async () => {
    const { w, remover } = setup({ failTrash: gid(2), failRestore: gid(1) })
    await expect(remover.remove(cid, 'trash')).rejects.toThrow(/G1.*in the trash/s)
    expect(w.collections.has(cid)).toBe(true)
  })

  it('reports what could not come back on undo, without losing the rest', async () => {
    const { w, remover } = setup({ failRestore: gid(1) })
    const result = await remover.remove(cid, 'trash')
    await expect(remover.restore(result)).rejects.toThrow(/still in the trash/)
    expect(w.collections.has(cid)).toBe(true)
    expect(w.gens.has(gid(2))).toBe(true)
  })

  it('refuses a missing collection', async () => {
    const { remover } = setup()
    await expect(remover.remove('5f2b8c1e-4d5a-4e6f-8a7b-9c0d1e2f3a4b', 'keep')).rejects.toThrow(
      /not found/,
    )
  })
})
