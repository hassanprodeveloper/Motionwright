import { z } from 'zod'
import { OutputRef } from '../outputs'

/** At most this many collections (an app choice, kept from spec 015). */
export const MAX_COLLECTIONS = 50
export const COLLECTION_NAME_MAX = 60

export const CollectionName = z.string().trim().min(1).max(COLLECTION_NAME_MAX)

/**
 * A named group of outputs across sessions (PRD R8). Membership lives on each output
 * (`Output.collectionIds`), so one output can be in several collections. Saved at
 * `<data>/collections/<id>.json`. Brand kit and destination moved to session state (ADR 0023).
 */
export const Collection = z.object({
  id: z.uuid(),
  name: CollectionName,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})
export type Collection = z.infer<typeof Collection>

/** A collection with what the list page shows. */
export const CollectionSummary = Collection.extend({
  itemCount: z.number().int().min(0),
  /** Up to four `app-media://` preview addresses of its newest outputs. */
  coverUrls: z.array(z.string()).max(4),
})
export type CollectionSummary = z.infer<typeof CollectionSummary>

/** What happens to the outputs when their collection is deleted. */
export const ItemsChoice = z.enum(['keep', 'trash'])
export type ItemsChoice = z.infer<typeof ItemsChoice>

export const CollectionMembers = z.object({
  id: z.uuid(),
  outputs: z.array(OutputRef).min(1).max(200),
})
export type CollectionMembers = z.infer<typeof CollectionMembers>
