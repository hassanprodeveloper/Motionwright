import type { ReactElement } from 'react'
import type { GalleryItem } from '@shared/assets/gallery'
import { pending } from '@shared/assets/pending'

export type GalleryCardProps = {
  item: GalleryItem
  onOpen: () => void
  /** Rename, export, add to collection, open session, delete. */
  onAction: (action: 'rename' | 'export' | 'collect' | 'session' | 'delete') => void
}

/**
 * One output: Astryx `ClickableCard` with a `Thumbnail` (or a kind `Icon` when there is no preview), the
 * title, `cardSubtitle`, a kind `Badge` and the current version; actions in a `MoreMenu`.
 */
export function GalleryCard(props: GalleryCardProps): ReactElement {
  return pending('GalleryCard', props)
}
