import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useBrand } from '../lib/use-brand'
import { useCollections } from '../lib/use-collections'
import { CollectionCard } from './CollectionCard'
import { CollectionDialog } from './CollectionDialog'
import { CollectionPage } from './CollectionPage'

/** Collections: playlists, Shorts series and sets of Reels, each with its own brand kit and look. */
export function CollectionsPage({ onOpenChat }: { onOpenChat: (id: string) => void }) {
  const api = useCollections()
  const brand = useBrand()
  const [isCreating, setCreating] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  if (openId)
    return (
      <CollectionPage
        id={openId}
        api={api}
        kits={brand.kits}
        onBack={() => setOpenId(null)}
        onOpenChat={onOpenChat}
      />
    )
  return (
    <Stack gap={4}>
      <Stack direction="horizontal" gap={3}>
        <Heading level={1}>Collections</Heading>
        <Button label="New collection" variant="primary" onClick={() => setCreating(true)} />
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
            onOpen={() => setOpenId(c.id)}
          />
        ))}
      </Grid>
      {isCreating && (
        <CollectionDialog
          kits={brand.kits}
          onClose={() => setCreating(false)}
          onSave={async (input) => void (await api.create(input))}
        />
      )}
    </Stack>
  )
}
