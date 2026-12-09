import type { CollectionService } from '../../collections/service'
import type { IpcHandlers } from '../register'

type CollectionChannel = Extract<keyof IpcHandlers, `collections:${string}`>

export const collectionHandlers = (
  collections: CollectionService,
): Pick<IpcHandlers, CollectionChannel> => ({
  'collections:list': () => collections.list(),
  'collections:get': ({ id }) => collections.get(id),
  'collections:create': (input) => collections.create(input),
  'collections:update': ({ id, ...input }) => collections.update(id, input),
  'collections:delete': ({ id, items }) => collections.remove(id, items),
  'collections:restore': (trash) => collections.restore(trash),
  'collections:move': ({ generationId, collectionId }) =>
    collections.move(generationId, collectionId),
})
