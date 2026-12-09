import { describe, expect, it } from 'vitest'
import type { Collection } from '@shared/collection'
import type { Generation } from '@shared/generation'
import { createMembers } from './members'

const cid = '3f2b8c1e-4d5a-4e6f-8a7b-9c0d1e2f3a4b'
const other = '4f2b8c1e-4d5a-4e6f-8a7b-9c0d1e2f3a4b'
const gen = (n: number, extra: Partial<Generation> = {}): Generation => ({
  id: `00000000-0000-4000-8000-00000000000${String(n)}`,
  title: `G${String(n)}`,
  kind: 'video',
  destination: 'youtube-short',
  createdAt: `2026-01-0${String(n)}T00:00:00.000Z`,
  ...extra,
})
const collection = (id: string, destination: Collection['destination']): Collection => ({
  id,
  name: 'C',
  destination,
  brandKitId: null,
  designBrief: null,
  createdAt: 'a',
  updatedAt: 'a',
})

function setup(busy: string[] = []) {
  const all = [gen(1, { collectionId: cid }), gen(2), gen(3, { collectionId: cid })]
  const collections = new Map([
    [cid, collection(cid, 'youtube-short')],
    [other, collection(other, 'youtube-video')],
  ])
  const members = createMembers({
    generations: {
      list: async () => [...all].reverse(),
      get: async (id) => all.find((g) => g.id === id),
      setCollection: async (id, c) => {
        const i = all.findIndex((g) => g.id === id)
        const next = { ...all[i]!, collectionId: c }
        if (c === undefined) delete next.collectionId
        all[i] = next
        return next
      },
    },
    collection: async (id) => collections.get(id),
    isBusy: (id) => busy.includes(id),
  })
  return { all, members }
}

describe('collection members', () => {
  it('lists the items in creation order', async () => {
    const { members } = setup()
    expect((await members.itemsOf(cid)).map((g) => g.title)).toEqual(['G1', 'G3'])
  })

  it('moves an item in and out, changing only collectionId', async () => {
    const { all, members } = setup()
    await members.move(all[1]!.id, cid)
    expect(all[1]?.collectionId).toBe(cid)
    await members.move(all[1]!.id, null)
    expect(all[1]?.collectionId).toBeUndefined()
  })

  it('refuses another destination, a missing collection and a busy item', async () => {
    const { all, members } = setup([`00000000-0000-4000-8000-000000000002`])
    await expect(members.move(all[0]!.id, other)).rejects.toThrow(/same destination/)
    await expect(members.move(all[0]!.id, '5f2b8c1e-4d5a-4e6f-8a7b-9c0d1e2f3a4b')).rejects.toThrow(
      /not found/,
    )
    await expect(members.move(all[1]!.id, cid)).rejects.toThrow(/Wait for the current work/)
    await expect(members.move('5f2b8c1e-4d5a-4e6f-8a7b-9c0d1e2f3a4b', cid)).rejects.toThrow(
      /does not exist/,
    )
  })

  it('clears every item of a collection', async () => {
    const { all, members } = setup()
    expect(await members.clearAll(cid)).toEqual([all[0]!.id, all[2]!.id])
    expect(all.every((g) => g.collectionId === undefined)).toBe(true)
  })
})
