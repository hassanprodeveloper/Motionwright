import type { ReactElement } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { ClickableCard } from '@astryxdesign/core/ClickableCard'
import { HStack } from '@astryxdesign/core/HStack'
import { MoreMenu } from '@astryxdesign/core/MoreMenu'
import { Text } from '@astryxdesign/core/Text'
import { Thumbnail } from '@astryxdesign/core/Thumbnail'
import { VStack } from '@astryxdesign/core/VStack'
import type { GalleryItem } from '@shared/assets/gallery'
import { OUTPUT_KIND_LABEL, cardSubtitle } from '../../lib/gallery/gallery-view'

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
export function GalleryCard({ item, onOpen, onAction }: GalleryCardProps): ReactElement {
  const kind = OUTPUT_KIND_LABEL[item.kind]
  return (
    <ClickableCard label={`Open ${item.title}`} onClick={onOpen}>
      <VStack gap={2}>
        {item.thumbnailUrl ? (
          <Thumbnail src={item.thumbnailUrl} alt={item.title} label={item.title} />
        ) : (
          <Badge label={kind} />
        )}
        <HStack gap={2} vAlign="center" hAlign="between">
          <VStack gap={0.5}>
            <Text weight="semibold" maxLines={1}>
              {item.title}
            </Text>
            <Text type="supporting" color="secondary" maxLines={1}>
              {cardSubtitle(item)}
            </Text>
          </VStack>
          <MoreMenu
            label={`Actions for ${item.title}`}
            items={[
              { label: 'Rename', onClick: () => onAction('rename') },
              { label: 'Export', onClick: () => onAction('export') },
              { label: 'Add to collection', onClick: () => onAction('collect') },
              { label: 'Open chat', onClick: () => onAction('session') },
              { type: 'divider' },
              { label: 'Delete', onClick: () => onAction('delete') },
            ]}
          />
        </HStack>
        <HStack gap={1}>
          <Badge label={kind} />
          <Badge label={item.current} variant="info" />
        </HStack>
      </VStack>
    </ClickableCard>
  )
}
