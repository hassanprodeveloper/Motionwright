import type { GenerationStore } from '../generations/store'
import type { BrandWiring } from './port'
import { removeSnapshot, snapshotKit } from './snapshot'
import type { BrandStore } from './store'

/** Connects the kit store to generations: the chat asks it to give a generation its own copy of a kit. */
export function createBrandWiring({
  store,
  generations,
}: {
  store: BrandStore
  generations: Pick<GenerationStore, 'folder'>
}): BrandWiring {
  return {
    kits: () => store.list(),
    createKit: (input) => store.create(input),
    attach: async (generationId, kitId) => {
      const folder = generations.folder(generationId)
      const kit = kitId ? await store.get(kitId) : undefined
      if (kit) await snapshotKit(folder, kit, store.assetsDir(kit.id))
      else if (kitId === null) await removeSnapshot(folder)
    },
    attachDraft: (generationId, kit) => snapshotKit(generations.folder(generationId), kit, ''),
  }
}
