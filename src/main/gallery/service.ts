import type { GalleryItem } from '@shared/gallery'
import type { GenerationStore } from '../generations/store'
import type { VersionStore } from '../versions/store'
import { exportVideo } from './export'
import type { FolderDialog, SaveDialog } from './export'
import { createGalleryIndex } from './index'
import type { Thumbnailer } from './thumbnail'

export type GalleryService = {
  list: () => Promise<GalleryItem[]>
  rename: (id: string, title: string) => Promise<GalleryItem>
  export: (id: string, versionId?: string) => Promise<{ saved: boolean }>
  delete: (id: string) => Promise<{ trashId: string }>
  restore: (trashId: string) => Promise<GalleryItem>
}

type Deps = {
  generations: GenerationStore
  versions: VersionStore
  thumbnailer: Thumbnailer
  dialog: SaveDialog
  /** Where a slider's slides are saved. */
  folder?: FolderDialog
  /** True while an agent turn or a render runs for this generation. */
  isBusy: (id: string) => boolean
  dependentsOf: (id: string) => Promise<string[]>
  collectionNameOf?: (collectionId: string) => Promise<string | undefined>
}

/** Everything the Gallery page can do, behind the five `gallery:*` channels. */
export function createGalleryService(deps: Deps): GalleryService {
  const { generations, versions, dialog, folder, isBusy } = deps
  const index = createGalleryIndex(deps)
  const itemOf = async (id: string): Promise<GalleryItem> => {
    const item = await index.get(id)
    if (!item) throw new Error('This generation does not exist.')
    return item
  }
  return {
    list: index.list,
    rename: async (id, title) => {
      await generations.rename(id, title)
      return itemOf(id)
    },
    export: (id, versionId) =>
      exportVideo({ generations, versions, dialog, folder }, id, versionId),
    delete: async (id) => {
      if (isBusy(id)) throw new Error('Wait for the current work to finish before deleting.')
      return { trashId: await generations.moveToTrash(id) }
    },
    restore: async (trashId) => itemOf((await generations.restoreFromTrash(trashId)).id),
  }
}
