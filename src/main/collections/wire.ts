import { join } from 'node:path'
import { app } from 'electron'
import type { BrandStore } from '../brand/store'
import { createBrandWiring } from '../brand/attach'
import type { BriefService } from '../brief/service'
import type { ChatService } from '../chat/types'
import type { GalleryService } from '../gallery/service'
import type { GenerationStore } from '../generations/store'
import { inheritCollection } from './inherit'
import { createMembers } from './members'
import { createRemover } from './remove'
import { createCollectionService } from './service'
import { createCollectionStore } from './store'
import type { CollectionStore } from './store'

/** Collections as files under `<userData>/data/collections`; deleted ones go to the shared trash. */
export function createRealCollectionStore(): CollectionStore {
  const data = join(app.getPath('userData'), 'data')
  return createCollectionStore({ root: join(data, 'collections'), trashRoot: join(data, 'trash') })
}

export function createRealCollections(deps: {
  store: CollectionStore
  generations: GenerationStore
  brandStore: BrandStore
  briefs: BriefService
  chat: Pick<ChatService, 'isBusy'>
  gallery: GalleryService
}) {
  const { store, generations, brandStore, briefs, chat, gallery } = deps
  const members = createMembers({ generations, collection: store.get, isBusy: chat.isBusy })
  const service = createCollectionService({
    store,
    members,
    remover: createRemover({ generations, collections: store, isBusy: chat.isBusy }),
    kits: () => brandStore.list(),
    checkBrief: briefs.check,
    thumbnails: async () =>
      new Map((await gallery.list()).flatMap((i) => (i.thumbnail ? [[i.id, i.thumbnail]] : []))),
  })
  const brand = createBrandWiring({ store: brandStore, generations })
  return {
    service,
    start: {
      get: store.get,
      inherit: (generationId: string, collection: Parameters<typeof inheritCollection>[2]) =>
        inheritCollection({ generations, brand, briefs }, generationId, collection),
    },
  }
}
