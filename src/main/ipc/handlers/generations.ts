import { DESTINATIONS } from '@shared/generation'
import type { Collection } from '@shared/collection'
import type { BriefService } from '../../brief/service'
import type { GenerationStore } from '../../generations/store'
import type { IpcHandlers } from '../register'

export const generationHandlers = (
  store: GenerationStore,
  briefs?: Pick<BriefService, 'check' | 'apply'>,
  /** Starting inside a collection (spec 015): look it up, then hand its kit and brief to the new item. */
  collections?: {
    get: (id: string) => Promise<Collection | undefined>
    inherit: (generationId: string, collection: Collection) => Promise<string[]>
  },
): Pick<IpcHandlers, 'generations:create' | 'generations:list' | 'generations:get'> => ({
  'generations:create': async ({ kind, destination, title, designBrief, collectionId }) => {
    const collection = collectionId ? await collections?.get(collectionId) : undefined
    if (collectionId && !collection) throw new Error('That collection was not found.')
    if (collection && collection.destination !== destination)
      throw new Error('A collection only holds items with the same destination.')
    const brief = designBrief?.trim() ? designBrief : undefined
    if (brief) briefs?.check(brief) // refuses an invalid brief before anything is created
    const g = await store.create({
      kind,
      destination,
      title: title ?? DESTINATIONS.find((d) => d.id === destination)?.label ?? 'New generation',
      ...(collection ? { collectionId: collection.id } : {}),
    })
    if (collection) await collections?.inherit(g.id, collection)
    else if (brief) await briefs?.apply(g.id, brief)
    return g
  },
  'generations:list': () => store.list(),
  'generations:get': async ({ id }) => (await store.get(id)) ?? null,
})
