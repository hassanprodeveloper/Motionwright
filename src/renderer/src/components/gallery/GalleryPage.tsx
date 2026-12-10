import type { ReactElement } from 'react'
import type { CollectionSummary } from '@shared/assets/collections'
import type { GalleryFilter, GalleryItem } from '@shared/assets/gallery'
import type { OutputRef } from '@shared/outputs'
import { pending } from '@shared/assets/pending'

export type GalleryPageProps = {
  items: readonly GalleryItem[]
  collections: readonly CollectionSummary[]
  filter: GalleryFilter
  onFilter: (filter: GalleryFilter) => void
  /** Opens the output detail (versions, rollback, pin to library). */
  onOpen: (ref: OutputRef) => void
  /** Jumps to the session that made it. */
  onOpenSession: (sessionId: string) => void
  onRename: (ref: OutputRef, title: string) => void
  onExport: (ref: OutputRef) => void
  onDelete: (ref: OutputRef) => void
  onAddToCollection: (ref: OutputRef, collectionId: string) => void
}

/**
 * Outputs across sessions (PRD R8): toolbar with search (`TextInput`), kind chips (`SegmentedControl`) and a
 * collection `Selector`; a `Grid` of `GalleryCard`s; `EmptyState` "No outputs yet" or "No outputs match".
 * Data comes from `outputs:list`; the page holds no fetching logic (a `use-gallery` hook does, Phase 1).
 */
export function GalleryPage(props: GalleryPageProps): ReactElement {
  return pending('GalleryPage', props)
}
