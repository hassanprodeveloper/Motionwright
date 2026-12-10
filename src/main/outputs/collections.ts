import type { Collection, CollectionSummary, ItemsChoice } from '@shared/assets/collections'
import type { Output, OutputRef } from '@shared/outputs'
import type { TrashStore } from '../assets/trash/store'
import type { OutputFiles } from './store'
import * as files from './collection-files'

export type CollectionDeps = {
  dataDir: string
  now: () => Date
  newId: () => string
  outputs: Pick<OutputFiles, 'list' | 'setCollections' | 'remove' | 'get' | 'folder'>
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

const refOf = (o: Output): OutputRef => ({ sessionId: o.sessionId, outputId: o.id })

/** Saved at `<data>/collections/<id>.json`; membership lives on each output (`collectionIds`). */
export function createCollectionService(deps: CollectionDeps): CollectionService {
  const { dataDir, outputs } = deps
  const load = async (id: string): Promise<Collection> => {
    const c = await files.readCollection(dataDir, id)
    if (!c) throw new Error('This collection does not exist.')
    return c
  }
  const members = async (id: string): Promise<Output[]> =>
    (await outputs.list()).filter((o) => o.collectionIds.includes(id))
  const join = async (id: string, refs: OutputRef[]): Promise<void> => {
    for (const r of refs) {
      const o = await outputs.get(r.sessionId, r.outputId)
      if (o && !o.collectionIds.includes(id))
        await outputs.setCollections(r.sessionId, r.outputId, [...o.collectionIds, id])
    }
  }
  const leave = async (id: string, refs: OutputRef[]): Promise<void> => {
    for (const r of refs) {
      const o = await outputs.get(r.sessionId, r.outputId)
      if (o?.collectionIds.includes(id)) {
        const ids = o.collectionIds.filter((x) => x !== id)
        await outputs.setCollections(r.sessionId, r.outputId, ids)
      }
    }
  }
  deps.trash.onRestore('collection', async (_path, meta) => {
    const extra = files.CollectionTrashExtra.safeParse(meta.extra)
    if (extra.success) await join(extra.data.collectionId, extra.data.members)
  })

  return {
    list: async () => {
      const all = await outputs.list()
      return Promise.all(
        (await files.readCollections(dataDir)).map(async (c) => {
          const inside = all.filter((o) => o.collectionIds.includes(c.id))
          const covers = await Promise.all(inside.slice(0, 4).map((o) => deps.coverOf(refOf(o))))
          const coverUrls = covers.filter((u): u is string => u !== undefined)
          return { ...c, itemCount: inside.length, coverUrls }
        }),
      )
    },
    get: (id) => files.readCollection(dataDir, id),
    create: async (name) => {
      const all = await files.readCollections(dataDir)
      const checked = files.checkName(name, all)
      files.checkRoom(all)
      const now = deps.now().toISOString()
      const c = { id: deps.newId(), name: checked, createdAt: now, updatedAt: now }
      return files.writeCollection(dataDir, c)
    },
    rename: async (id, name) => {
      const c = await load(id)
      const others = (await files.readCollections(dataDir)).filter((x) => x.id !== id)
      const checked = files.checkName(name, others)
      return files.writeCollection(dataDir, {
        ...c,
        name: checked,
        updatedAt: deps.now().toISOString(),
      })
    },
    delete: async (id, items) => {
      const c = await load(id)
      const inside = await members(id)
      if (items === 'trash' && inside.some((o) => deps.isBusy(o.sessionId)))
        throw new Error('A chat with outputs in this collection is still working; wait for it.')
      const refs = inside.map(refOf)
      if (items === 'keep') await leave(id, refs)
      const moved = items === 'trash' ? inside.map((o) => outputs.folder(o.sessionId, o.id)) : []
      return {
        trashId: await deps.trash.putMany([files.collectionFile(dataDir, id), ...moved], {
          kind: 'collection',
          title: c.name,
          extra: { collectionId: id, members: refs },
        }),
      }
    },
    addOutputs: async (id, refs) => {
      await load(id)
      await join(id, refs)
    },
    removeOutputs: async (id, refs) => {
      await load(id)
      await leave(id, refs)
    },
  }
}
