import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { GalleryItem } from '@shared/gallery'
import { DESTINATIONS } from '@shared/generation'
import { statusTag, thumbnailUrl, versionBadge } from '../lib/gallery-view'

const frame = {
  width: '100%',
  aspectRatio: '16 / 9',
  display: 'grid',
  placeItems: 'center',
  position: 'relative',
  overflow: 'hidden',
  background: 'var(--color-background-muted)',
} as const

/** One generation in the grid: its thumbnail (or a placeholder), title, destination and current version. */
export function GalleryCard({ item, onOpen }: { item: GalleryItem; onOpen: () => void }) {
  const url = thumbnailUrl(item)
  const tag = statusTag(item)
  const destination = DESTINATIONS.find((d) => d.id === item.destination)?.label ?? item.destination
  return (
    <Card padding={0}>
      <Stack gap={0}>
        <div style={frame}>
          {url ? (
            <img
              src={url}
              alt={`Thumbnail of ${item.title}`}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'contain',
              }}
            />
          ) : (
            <Text type="supporting">{item.currentVersionId ? 'No preview' : 'No video yet'}</Text>
          )}
        </div>
        <Stack gap={2} padding={4}>
          <Heading level={3}>{item.title}</Heading>
          <Text type="supporting">{destination}</Text>
          <Stack direction="horizontal" gap={2}>
            {item.currentVersionId && <Badge label={versionBadge(item)} />}
            {tag && <Badge label={tag} variant="warning" />}
            {item.collectionName && <Badge label={item.collectionName} />}
          </Stack>
          <Button label="Open" onClick={onOpen} />
        </Stack>
      </Stack>
    </Card>
  )
}
