import type { ReactElement } from 'react'
import type { CollectionSummary, ItemsChoice } from '@shared/assets/collections'
import { pending } from '@shared/assets/pending'

export type CollectionsPageProps = {
  collections: readonly CollectionSummary[]
  /** Opens the Gallery filtered to this collection. */
  onOpen: (id: string) => void
  onCreate: (name: string) => void
  onRename: (id: string, name: string) => void
  onDelete: (id: string, items: ItemsChoice) => void
}

/**
 * Collections of outputs (PRD R8): a `Grid` of `ClickableCard`s with a 2x2 cover of `Thumbnail`s, the name
 * and `itemCountLabel`; "New collection" `Button` (disabled `atLimit`); rename and delete in a `MoreMenu`;
 * delete opens an `AlertDialog` built from `deleteCollectionPrompt`. `EmptyState` "No collections yet".
 */
export function CollectionsPage(props: CollectionsPageProps): ReactElement {
  return pending('CollectionsPage', props)
}
