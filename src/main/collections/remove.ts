import type { Collection, CollectionTrash, ItemsChoice } from '@shared/collection'
import type { Generation } from '@shared/generation'

type Deps = {
  generations: {
    list: () => Promise<Generation[]>
    setCollection: (id: string, collectionId: string | undefined) => Promise<Generation>
    moveToTrash: (id: string) => Promise<string>
    restoreFromTrash: (trashId: string) => Promise<Generation>
  }
  collections: {
    get: (id: string) => Promise<Collection | undefined>
    remove: (id: string) => Promise<string>
    restore: (trashId: string) => Promise<void>
  }
  isBusy: (id: string) => boolean
}

const count = (n: number): string => `${String(n)} item${n === 1 ? '' : 's'}`

/** Delete a collection with a choice for its items, and bring it all back with one undo (ADR 0009, spec 015). */
export function createRemover({ generations, collections, isBusy }: Deps) {
  const itemsOf = async (id: string): Promise<Generation[]> =>
    (await generations.list())
      .filter((g) => g.collectionId === id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))

  /** Moves the items to the trash one by one; on a failure puts back what it moved. */
  async function trashItems(items: readonly Generation[]): Promise<string[]> {
    const moved: { g: Generation; trashId: string }[] = []
    try {
      for (const g of items) moved.push({ g, trashId: await generations.moveToTrash(g.id) })
      return moved.map((m) => m.trashId)
    } catch (error) {
      const failed = items[moved.length]
      const stuck: string[] = []
      for (const m of moved.reverse())
        await generations.restoreFromTrash(m.trashId).catch(() => stuck.push(`"${m.g.title}"`))
      const why = error instanceof Error ? error.message : 'Unknown error.'
      throw new Error(
        stuck.length
          ? `Could not move "${failed?.title ?? 'an item'}" to the trash (${why}), and ${stuck.join(', ')} could not be put back: they are in the trash, so restore them from Storage. The collection was not deleted.`
          : `Could not move "${failed?.title ?? 'an item'}" to the trash (${why}). Nothing was deleted.`,
        { cause: error },
      )
    }
  }

  return {
    remove: async (id: string, choice: ItemsChoice): Promise<CollectionTrash> => {
      if (!(await collections.get(id))) throw new Error('That collection was not found.')
      const items = await itemsOf(id)
      if (choice === 'trash') {
        const busy = items.find((g) => isBusy(g.id))
        if (busy)
          throw new Error(`Wait for "${busy.title}" to finish before deleting its collection.`)
        const itemTrashIds = await trashItems(items)
        try {
          const collectionTrashId = await collections.remove(id)
          return { collectionTrashId, itemTrashIds, keptItemIds: [] }
        } catch (error) {
          for (const trashId of itemTrashIds)
            await generations.restoreFromTrash(trashId).catch(() => undefined)
          throw error
        }
      }
      for (const g of items) await generations.setCollection(g.id, undefined)
      try {
        const collectionTrashId = await collections.remove(id)
        return { collectionTrashId, itemTrashIds: [], keptItemIds: items.map((g) => g.id) }
      } catch (error) {
        for (const g of items) await generations.setCollection(g.id, id).catch(() => undefined)
        throw error
      }
    },

    /** Brings the collection back, then its trashed items (they keep their `collectionId`), then the kept ones. */
    restore: async ({
      collectionTrashId,
      itemTrashIds,
      keptItemIds,
    }: CollectionTrash): Promise<void> => {
      await collections.restore(collectionTrashId)
      const id = /^collection-([0-9a-f-]{36})-/i.exec(collectionTrashId)?.[1]
      let left = 0
      for (const trashId of itemTrashIds)
        await generations.restoreFromTrash(trashId).catch(() => left++)
      if (id)
        for (const gid of keptItemIds) await generations.setCollection(gid, id).catch(() => left++)
      if (left)
        throw new Error(
          `The collection is back, but ${count(left)} could not be restored and ${left === 1 ? 'is' : 'are'} still in the trash. Restore ${left === 1 ? 'it' : 'them'} from Storage.`,
        )
    },
  }
}
