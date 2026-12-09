import type { BrandAssetRole, BrandKit, BrandKitInput, BrandUsage } from '@shared/brand'
import { assetFile } from './assets'
import type { BrandAssets } from './assets'
import type { CollectionStore } from '../collections/store'
import type { BrandStore } from './store'
import type { Dependents } from './usage'

type Deps = {
  store: BrandStore
  assets: Pick<BrandAssets, 'importAsset' | 'clearAsset'>
  /** Providers of "what uses this kit"; generations now, collections later. */
  dependents: readonly Dependents[]
  /** Collections that point at a kit; deleting the kit clears it from them (spec 015). */
  collections?: Pick<CollectionStore, 'usingKit' | 'clearKit'>
}

export type BrandService = ReturnType<typeof createBrandService>

/** What the renderer can do with brand kits; every call is validated by the IPC contract. */
export function createBrandService({ store, assets, dependents, collections }: Deps) {
  return {
    list: (): Promise<BrandKit[]> => store.list(),
    get: async (id: string): Promise<BrandKit | null> => (await store.get(id)) ?? null,
    create: (input: BrandKitInput): Promise<BrandKit> => store.create(input),
    update: (id: string, input: BrandKitInput): Promise<BrandKit> => store.update(id, input),
    duplicate: (id: string): Promise<BrandKit> => store.duplicate(id),
    importAsset: (id: string, role: BrandAssetRole): Promise<BrandKit | null> =>
      assets.importAsset(id, role),
    clearAsset: (id: string, role: BrandAssetRole): Promise<BrandKit> =>
      assets.clearAsset(id, role),
    usage: async (id: string): Promise<BrandUsage> => ({
      titles: (await Promise.all(dependents.map((d) => d(id)))).flat(),
      collections: (await collections?.usingKit(id)) ?? [],
    }),
    /** Moves the kit to the trash. Generations keep their own copy, so nothing breaks (ADR 0009, 0010). */
    remove: async (id: string): Promise<void> => {
      await store.remove(id)
      await collections?.clearKit(id)
    },
    assetUrl: async (id: string, role: BrandAssetRole): Promise<string | null> => {
      const kit = await store.get(id)
      const file = kit && assetFile(kit, role)
      return file ? `app-media://brand/${id}/${encodeURIComponent(file)}` : null
    },
  }
}
