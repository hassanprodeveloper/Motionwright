import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createBrandAssets } from './assets'
import { createBrandService } from './service'
import type { BrandService } from './service'
import { createBrandStore } from './store'
import { input } from './test-kit'
import { generationDependents } from './usage'

let service: BrandService
let users: { title: string; brandKitId: string | null }[]
let extra: string[]

beforeEach(async () => {
  const dir = await mkdtemp(join(tmpdir(), 'mw-brand-svc-'))
  const store = createBrandStore({ root: join(dir, 'kits'), trashRoot: join(dir, 'trash') })
  users = []
  extra = []
  service = createBrandService({
    store,
    assets: createBrandAssets({ store, pickFile: async () => undefined }),
    dependents: [
      generationDependents({
        list: async () => users.map((u, i) => ({ id: String(i), title: u.title })),
        readSettings: async (id) => ({ brandKitId: users[Number(id)]?.brandKitId ?? null }),
      }),
      async () => extra,
    ],
  })
})

describe('brand service usage and delete', () => {
  it('lists the generations that use the kit, by title', async () => {
    const kit = await service.create(input())
    users = [
      { title: 'Launch teaser', brandKitId: kit.id },
      { title: 'Other', brandKitId: null },
      { title: 'Promo', brandKitId: kit.id },
    ]
    expect((await service.usage(kit.id)).titles.sort()).toEqual(['Launch teaser', 'Promo'])
  })

  it('adds the titles of every other dependents provider (collections later)', async () => {
    const kit = await service.create(input())
    extra = ['Collection: Spring']
    expect((await service.usage(kit.id)).titles).toEqual(['Collection: Spring'])
  })

  it('deletes a kit even when generations use it: they keep their own copy', async () => {
    const kit = await service.create(input())
    users = [{ title: 'Teaser', brandKitId: kit.id }]
    await service.remove(kit.id)
    expect(await service.list()).toEqual([])
    expect(await service.get(kit.id)).toBeNull()
  })

  it('returns no asset url when nothing is uploaded', async () => {
    const kit = await service.create(input())
    expect(await service.assetUrl(kit.id, 'logo')).toBeNull()
  })
})
