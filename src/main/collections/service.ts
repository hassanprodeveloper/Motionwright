import type {
  Collection,
  CollectionInput,
  CollectionSummary,
  CollectionTrash,
  ItemsChoice,
} from '@shared/collection'
import { DESTINATIONS } from '@shared/generation'
import type { Members } from './members'
import type { createRemover } from './remove'
import type { CollectionStore } from './store'

type Deps = {
  store: CollectionStore
  members: Members
  remover: ReturnType<typeof createRemover>
  kits: () => Promise<readonly { id: string; name: string }[]>
  /** Throws an Error that says which part is wrong when the brief does not parse (spec 014 parser). */
  checkBrief: (markdown: string) => unknown
  /** Thumbnail path per generation id, relative to the generation folder. */
  thumbnails: () => Promise<Map<string, string>>
}

export type CollectionService = ReturnType<typeof createCollectionService>

/** Everything the Collections pages can do, behind the `collections:*` channels. */
export function createCollectionService(d: Deps) {
  const { store, members } = d

  /** Trims the brief (empty means none) and checks the kit and the brief before anything is saved. */
  async function checked(input: CollectionInput): Promise<CollectionInput> {
    const designBrief = input.designBrief?.trim() ? input.designBrief : null
    if (input.brandKitId && !(await d.kits()).some((k) => k.id === input.brandKitId))
      throw new Error('That brand kit was not found.')
    if (designBrief) d.checkBrief(designBrief)
    return { ...input, designBrief }
  }

  const summarise = async (
    c: Collection,
    kits: readonly { id: string; name: string }[],
    thumbs: Map<string, string>,
  ): Promise<CollectionSummary> => {
    const items = await members.itemsOf(c.id)
    const covers = items.flatMap((g) => {
      const path = thumbs.get(g.id)
      return path ? [{ generationId: g.id, path }] : []
    })
    return {
      ...c,
      itemCount: items.length,
      coverThumbnails: covers.slice(0, 4),
      brandKitName: kits.find((k) => k.id === c.brandKitId)?.name ?? null,
      destinationLabel: DESTINATIONS.find((x) => x.id === c.destination)?.label ?? c.destination,
    }
  }

  return {
    list: async (): Promise<CollectionSummary[]> => {
      const [all, kits, thumbs] = await Promise.all([store.list(), d.kits(), d.thumbnails()])
      return Promise.all(all.map((c) => summarise(c, kits, thumbs)))
    },
    get: async (id: string) => {
      const collection = await store.get(id)
      if (!collection) return null
      return { collection, itemIds: (await members.itemsOf(id)).map((g) => g.id) }
    },
    create: async (input: CollectionInput): Promise<Collection> =>
      store.create(await checked(input)),
    update: async (id: string, input: CollectionInput): Promise<Collection> => {
      const old = await store.get(id)
      if (!old) throw new Error('That collection was not found.')
      if (old.destination !== input.destination && (await members.itemsOf(id)).length > 0)
        throw new Error('The destination cannot change once the collection has items.')
      return store.update(id, await checked(input))
    },
    remove: (id: string, items: ItemsChoice): Promise<CollectionTrash> =>
      d.remover.remove(id, items),
    restore: (trash: CollectionTrash): Promise<void> => d.remover.restore(trash),
    move: members.move,
  }
}
