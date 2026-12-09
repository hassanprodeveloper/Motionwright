import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createGenerationStore } from '../generations/store'
import { createVersionStore } from '../versions/store'
import { createFakeThumbnailer } from './fake'
import { createGalleryIndex } from './index'

const cid = '3f2b8c1e-4d5a-4e6f-8a7b-9c0d1e2f3a4b'

describe('gallery items and collections', () => {
  it('carry the collection id and name, and none for a one-off', async () => {
    const generations = createGenerationStore(join(await mkdtemp(join(tmpdir(), 'mw-gc-')), 'g'))
    const gallery = createGalleryIndex({
      generations,
      versions: createVersionStore(generations.folder),
      thumbnailer: createFakeThumbnailer(false),
      dependentsOf: async () => [],
      collectionNameOf: async (id) => (id === cid ? 'Shorts series' : undefined),
    })
    const inside = await generations.create({
      kind: 'video',
      destination: 'youtube-short',
      title: 'In',
      collectionId: cid,
    })
    const alone = await generations.create({
      kind: 'video',
      destination: 'youtube-short',
      title: 'Alone',
    })
    expect(await gallery.get(inside.id)).toMatchObject({
      collectionId: cid,
      collectionName: 'Shorts series',
    })
    const one = await gallery.get(alone.id)
    expect(one?.collectionId).toBeUndefined()
    expect(one?.collectionName).toBeUndefined()
  })

  it('keeps the id when the collection is gone, without a name', async () => {
    const generations = createGenerationStore(join(await mkdtemp(join(tmpdir(), 'mw-gc-')), 'g'))
    const gallery = createGalleryIndex({
      generations,
      versions: createVersionStore(generations.folder),
      thumbnailer: createFakeThumbnailer(false),
      dependentsOf: async () => [],
      collectionNameOf: async () => undefined,
    })
    const g = await generations.create({
      kind: 'video',
      destination: 'youtube-short',
      title: 'In',
      collectionId: cid,
    })
    const item = await gallery.get(g.id)
    expect(item?.collectionName).toBeUndefined()
    expect(item?.collectionId).toBeUndefined()
  })
})
