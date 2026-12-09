import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createCollectionStore } from '../collections/store'
import { createBrandAssets } from './assets'
import { createBrandService } from './service'
import { createBrandStore } from './store'
import { input } from './test-kit'

async function setup() {
  const dir = await mkdtemp(join(tmpdir(), 'mw-brand-coll-'))
  const store = createBrandStore({ root: join(dir, 'kits'), trashRoot: join(dir, 'trash') })
  const collections = createCollectionStore({
    root: join(dir, 'collections'),
    trashRoot: join(dir, 'trash'),
  })
  const service = createBrandService({
    store,
    assets: createBrandAssets({ store, pickFile: async () => undefined }),
    dependents: [],
    collections,
  })
  return { service, collections }
}
const spec = (name: string, brandKitId: string | null) => ({
  name,
  destination: 'youtube-short' as const,
  brandKitId,
  designBrief: null,
})

describe('brand kit and collections', () => {
  it('lists the collections that use the kit', async () => {
    const { service, collections } = await setup()
    const kit = await service.create(input())
    await collections.create(spec('Shorts', kit.id))
    await collections.create(spec('Other', null))
    expect((await service.usage(kit.id)).collections).toEqual(['Shorts'])
  })

  it('deleting the kit clears it in those collections and keeps them', async () => {
    const { service, collections } = await setup()
    const kit = await service.create(input())
    const c = await collections.create(spec('Shorts', kit.id))
    await service.remove(kit.id)
    expect((await collections.get(c.id))?.brandKitId).toBeNull()
    expect(await service.get(kit.id)).toBeNull()
  })
})
