import { z } from 'zod'
import { BRIEF_MAX } from './design-brief'
import { DestinationId } from './presets/schema'

/** At most this many collections (an app choice, spec 015). */
export const MAX_COLLECTIONS = 50

/** What the user fills in. The brief is Markdown, checked with the brief parser on save. */
export const CollectionInput = z.object({
  name: z.string().trim().min(1).max(60),
  destination: DestinationId,
  brandKitId: z.string().min(1).nullable(),
  designBrief: z.string().max(BRIEF_MAX).nullable(),
})
export type CollectionInput = z.infer<typeof CollectionInput>

/** A shared brand kit, one destination and an optional design brief. Membership lives on each generation. */
export const Collection = CollectionInput.extend({
  id: z.uuid(),
  createdAt: z.string(),
  updatedAt: z.string(),
})
export type Collection = z.infer<typeof Collection>

/** One cover image: a thumbnail path relative to its generation's folder. */
export const CoverThumbnail = z.object({ generationId: z.uuid(), path: z.string() })

/** A collection with what the list page shows. */
export const CollectionSummary = Collection.extend({
  itemCount: z.number().int().min(0),
  coverThumbnails: z.array(CoverThumbnail).max(4),
  brandKitName: z.string().nullable(),
  destinationLabel: z.string(),
})
export type CollectionSummary = z.infer<typeof CollectionSummary>

export const CollectionRef = z.object({ id: z.uuid() })

/** What happens to the items when their collection is deleted. */
export const ItemsChoice = z.enum(['keep', 'trash'])
export type ItemsChoice = z.infer<typeof ItemsChoice>

/** What `collections:restore` needs to bring the collection and all its items back together. */
export const CollectionTrash = z.object({
  collectionTrashId: z.string().min(1),
  itemTrashIds: z.array(z.string().min(1)),
  /** Items that stayed as one-offs; undo puts them back in the collection. */
  keptItemIds: z.array(z.uuid()),
})
export type CollectionTrash = z.infer<typeof CollectionTrash>
