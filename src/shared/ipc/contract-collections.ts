import { z } from 'zod'
import {
  Collection,
  CollectionInput,
  CollectionRef,
  CollectionSummary,
  CollectionTrash,
  ItemsChoice,
} from '../collection'

/** Collection channels (spec 015), spread into the main contract. */
export const collectionsContract = {
  'collections:list': { input: z.void(), output: z.array(CollectionSummary) },
  /** The collection plus the ids of its items, in creation order. */
  'collections:get': {
    input: CollectionRef,
    output: z.object({ collection: Collection, itemIds: z.array(z.uuid()) }).nullable(),
  },
  'collections:create': { input: CollectionInput, output: Collection },
  /** The destination cannot change once the collection has items. */
  'collections:update': { input: CollectionInput.extend(CollectionRef.shape), output: Collection },
  /** `items` says whether the items become one-offs or go to the trash too. */
  'collections:delete': {
    input: CollectionRef.extend({ items: ItemsChoice }),
    output: CollectionTrash,
  },
  'collections:restore': { input: CollectionTrash, output: z.void() },
  /** Changes only `collectionId`; the destination must match. Null makes the item a one-off. */
  'collections:move': {
    input: z.object({ generationId: z.uuid(), collectionId: z.uuid().nullable() }),
    output: z.void(),
  },
} as const
