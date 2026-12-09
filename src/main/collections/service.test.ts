import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { CollectionInput } from '@shared/collection'
import type { Generation } from '@shared/generation'
import { createMembers } from './members'
import { createRemover } from './remove'
import { createCollectionService } from './service'
import type { CollectionService } from './service'
import { createCollectionStore } from './store'

const gid = (n: number): string => `00000000-0000-4000-8000-00000000000${String(n)}`
const base: CollectionInput = {
  name: 'Shorts',
  destination: 'youtube-short',
  brandKitId: null,
  designBrief: null,
}

let service: CollectionService
let gens: Generation[]
let badBrief: boolean

beforeEach(async () => {
  const dir = await mkdtemp(join(tmpdir(), 'mw-coll-svc-'))
  const store = createCollectionStore({
    root: join(dir, 'collections'),
    trashRoot: join(dir, 'trash'),
  })
  gens = []
  badBrief = false
  const generations = {
    list: async () => gens,
    get: async (id: string) => gens.find((g) => g.id === id),
    setCollection: async (id: string, c: string | undefined) => {
      const g = gens.find((x) => x.id === id)!
      if (c) g.collectionId = c
      else delete g.collectionId
      return g
    },
    moveToTrash: async (id: string) => `${id}-t`,
    restoreFromTrash: async () => gens[0]!,
  }
  const members = createMembers({ generations, collection: store.get, isBusy: () => false })
  service = createCollectionService({
    store,
    members,
    remover: createRemover({ generations, collections: store, isBusy: () => false }),
    kits: async () => [{ id: 'kit', name: 'Acme' }],
    checkBrief: (md) => {
      if (badBrief) throw new Error('Colors: bad value.')
      return md
    },
    thumbnails: async () => new Map([[gid(1), 'versions/v1/thumb.jpg']]),
  })
})

const add = (n: number, collectionId?: string, destination = 'youtube-short'): void => {
  gens.push({
    id: gid(n),
    title: `G${String(n)}`,
    kind: 'video',
    destination,
    createdAt: String(n),
    ...(collectionId ? { collectionId } : {}),
  } as Generation)
}

describe('collection service', () => {
  it('creates with a kit and a brief, trims, and turns an empty brief into null', async () => {
    const c = await service.create({ ...base, brandKitId: 'kit', designBrief: '  ' })
    expect(c.designBrief).toBeNull()
    const d = await service.create({ ...base, name: 'B', designBrief: '# Brief' })
    expect(d.designBrief).toBe('# Brief')
  })

  it('refuses an unknown kit and a brief that does not parse, naming the part', async () => {
    await expect(service.create({ ...base, brandKitId: 'nope' })).rejects.toThrow(/brand kit/i)
    badBrief = true
    await expect(service.create({ ...base, designBrief: 'x' })).rejects.toThrow(/Colors: bad value/)
  })

  it('summarises items, covers, kit name and destination label', async () => {
    const c = await service.create({ ...base, brandKitId: 'kit' })
    add(1, c.id)
    add(2, c.id)
    add(3)
    const [s] = await service.list()
    expect(s).toMatchObject({
      itemCount: 2,
      brandKitName: 'Acme',
      destinationLabel: 'YouTube Short',
    })
    expect(s?.coverThumbnails).toEqual([{ generationId: gid(1), path: 'versions/v1/thumb.jpg' }])
  })

  it('get returns the item ids in creation order, or null', async () => {
    const c = await service.create(base)
    add(2, c.id)
    add(1, c.id)
    expect((await service.get(c.id))?.itemIds).toEqual([gid(1), gid(2)])
    expect(await service.get('5f2b8c1e-4d5a-4e6f-8a7b-9c0d1e2f3a4b')).toBeNull()
  })

  it('locks the destination once there is an item, but allows other edits', async () => {
    const c = await service.create(base)
    await service.update(c.id, { ...base, destination: 'youtube-video' })
    add(1, c.id, 'youtube-video')
    await expect(service.update(c.id, { ...base, destination: 'instagram-reel' })).rejects.toThrow(
      /destination cannot change/i,
    )
    const next = await service.update(c.id, { ...base, destination: 'youtube-video', name: 'New' })
    expect(next.name).toBe('New')
  })
})
