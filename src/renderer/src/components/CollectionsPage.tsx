import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useBrand } from '../lib/use-brand'
import { useCollections } from '../lib/use-collections'
import { CollectionCard } from './CollectionCard'

/** Collections: playlists, Shorts series and sets of Reels, each with its own brand kit and look. */
export function CollectionsPage() {
  const api = useCollections()
  const brand = useBrand()
  return (
    <Stack gap={4}>
      <Stack direction="horizontal" gap={3}>
        <Heading level={1}>Collections</Heading>
      </Stack>
      <Text type="supporting">
        A collection shares a brand kit, a destination and a design brief. Items also appear in the
        Gallery.
      </Text>
      {api.isLoaded && api.collections.length === 0 && (
        <Text type="supporting">
          No collections yet. Create one to start a series that keeps the same look.
        </Text>
      )}
      <Grid columns={{ minWidth: 280, repeat: 'fill' }} gap={4}>
        {api.collections.map((c) => (
          <CollectionCard
            key={c.id}
            collection={c}
            colors={brand.kits.find((k) => k.id === c.brandKitId)?.colors}
            onOpen={() => undefined}
          />
        ))}
      </Grid>
    </Stack>
  )
}
