import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { BrandColors } from '@shared/brand'
import type { CollectionSummary } from '@shared/collection'
import { itemCountLabel } from '../lib/collection-view'
import { ColorStrip } from './BrandVisuals'
import { CollectionCover } from './CollectionCover'

type Props = {
  collection: CollectionSummary
  /** The kit's colours for the strip; absent when the collection has no kit. */
  colors?: BrandColors
  onOpen: () => void
}

/** One collection in the list: covers, name, destination, kit strip and item count. */
export function CollectionCard({ collection, colors, onOpen }: Props) {
  return (
    <Card padding={0}>
      <Stack gap={0}>
        <CollectionCover covers={collection.coverThumbnails} />
        <Stack gap={2} padding={4}>
          <Heading level={3}>{collection.name}</Heading>
          <Text type="supporting">
            {collection.destinationLabel} · {itemCountLabel(collection.itemCount)}
          </Text>
          {colors && <ColorStrip colors={colors} />}
          <Button label="Open" onClick={onOpen} />
        </Stack>
      </Stack>
    </Card>
  )
}
