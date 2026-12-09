import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Stack } from '@astryxdesign/core/Stack'
import { useBrand } from '../lib/use-brand'
import { useCollections } from '../lib/use-collections'
import { CollectionCard } from './CollectionCard'
import { CollectionDialog } from './CollectionDialog'
import { CollectionPage } from './CollectionPage'
import { PageHeader } from './PageHeader'
import { DataState } from './states/DataState'
import { screenState } from '../lib/screen-state'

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
      <PageHeader
        title="Collections"
        subtitle="A collection shares a brand kit, a destination and a design brief. Items also appear in the Gallery."
        actions={
          <Button label="New collection" variant="primary" onClick={() => setCreating(true)} />
        }
      />
      <DataState
        state={screenState({
          isLoaded: api.isLoaded,
          error: api.error,
          count: api.collections.length,
        })}
        error={api.error}
        onRetry={() => void api.retry()}
        empty={{
          title: 'No collections yet',
          description: 'Create one to start a series that keeps the same look.',
          actions: (
            <Button label="New collection" variant="primary" onClick={() => setCreating(true)} />
          ),
        }}
      >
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
      </DataState>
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
