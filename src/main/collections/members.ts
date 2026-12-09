import type { Collection } from '@shared/collection'
import type { Generation } from '@shared/generation'

type Deps = {
  generations: {
    list: () => Promise<Generation[]>
    get: (id: string) => Promise<Generation | undefined>
    /** Sets or clears the one field; the generation keeps its own kit and brief. */
    setCollection: (id: string, collectionId: string | undefined) => Promise<Generation>
  }
  collection: (id: string) => Promise<Collection | undefined>
  /** True while an agent turn or a render runs for the generation (same check as rename and delete). */
  isBusy: (id: string) => boolean
}

export type Members = ReturnType<typeof createMembers>

/** Membership lives only on `generation.json`, so there is no second list to keep in step (spec 015). */
export function createMembers({ generations, collection, isBusy }: Deps) {
  const itemsOf = async (collectionId: string): Promise<Generation[]> =>
    (await generations.list())
      .filter((g) => g.collectionId === collectionId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))

  return {
    itemsOf,
    /** Moves one generation into a collection with the same destination, or out with null. */
    move: async (generationId: string, collectionId: string | null): Promise<void> => {
      const g = await generations.get(generationId)
      if (!g) throw new Error('This generation does not exist.')
      if (isBusy(generationId))
        throw new Error('Wait for the current work to finish before moving it.')
      if (collectionId !== null) {
        const c = await collection(collectionId)
        if (!c) throw new Error('That collection was not found.')
        if (c.destination !== g.destination)
          throw new Error('A collection only holds items with the same destination.')
      }
      await generations.setCollection(generationId, collectionId ?? undefined)
    },
    /** Makes every item of the collection a one-off; returns their ids. */
    clearAll: async (collectionId: string): Promise<string[]> => {
      const ids: string[] = []
      for (const g of await itemsOf(collectionId)) {
        await generations.setCollection(g.id, undefined)
        ids.push(g.id)
      }
      return ids
    },
  }
}
