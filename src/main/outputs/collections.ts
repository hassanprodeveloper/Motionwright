import type { Collection, CollectionSummary, ItemsChoice } from '@shared/assets/collections'
import type { OutputRef } from '@shared/outputs'
import type { TrashStore } from '../assets/trash/store'
import { todo } from '../assets/pending'
import type { OutputFiles } from './store'

export type CollectionDeps = {
  dataDir: string
  now: () => Date
  newId: () => string
  outputs: Pick<OutputFiles, 'list' | 'setCollections' | 'remove'>
  trash: Pick<TrashStore, 'put' | 'putMany' | 'onRestore'>
  /** `app-media://` preview of an output, when it has one (shared with the gallery). */
  coverOf: (ref: OutputRef) => Promise<string | undefined>
  /** A turn or a queued/running job in this session (same rule as `outputs:delete`). */
  isBusy: (sessionId: string) => boolean
}

/** Collections on outputs (PRD R8), behind the `collections:*` channels. */
export type CollectionService = {
  /** Name order, with item count and up to four covers of the newest outputs. */
  list: () => Promise<CollectionSummary[]>
  get: (id: string) => Promise<Collection | undefined>
  /** At most MAX_COLLECTIONS; names are unique, case-insensitive. */
  create: (name: string) => Promise<Collection>
  rename: (id: string, name: string) => Promise<Collection>
  /**
   * `keep`: outputs only leave the collection. `trash`: they go to the trash too. Either way one trash item
   * (kind `collection`) holds the collection and remembers members and trashed outputs, so a restore brings
   * the collection, its outputs and the membership back together. `trash` refuses with a plain reason
   * (nothing moved) while any member output's session is busy; `keep` is always allowed.
   */
  delete: (id: string, items: ItemsChoice) => Promise<{ trashId: string }>
  /** Adding an output twice is a no-op; an unknown collection throws a plain error. */
  addOutputs: (id: string, outputs: OutputRef[]) => Promise<void>
  removeOutputs: (id: string, outputs: OutputRef[]) => Promise<void>
}

/** Saved at `<data>/collections/<id>.json`; membership lives on each output (`collectionIds`). */
export function createCollectionService(deps: CollectionDeps): CollectionService {
  return {
    list: () => todo('CollectionService.list', deps),
    get: (id) => todo('CollectionService.get', id),
    create: (name) => todo('CollectionService.create', name),
    rename: (id, name) => todo('CollectionService.rename', id, name),
    delete: (id, items) => todo('CollectionService.delete', id, items),
    addOutputs: (id, outputs) => todo('CollectionService.addOutputs', id, outputs),
    removeOutputs: (id, outputs) => todo('CollectionService.removeOutputs', id, outputs),
  }
}
