import { useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { BrandKit } from '@shared/brand'
import { DESTINATIONS } from '@shared/generation'
import { itemCountLabel } from '../lib/collection-view'
import type { CollectionsApi } from '../lib/use-collections'
import { useGallery } from '../lib/use-gallery'
import { useGenerations } from '../lib/use-generations'
import { ColorStrip } from './BrandVisuals'
import { CollectionDeleteHost } from './CollectionDeleteHost'
import { CollectionDialog } from './CollectionDialog'
import { GalleryCard } from './GalleryCard'
import { GalleryDetailHost } from './GalleryDetailHost'
import { MoveToCollectionDialog } from './MoveToCollectionDialog'
import { StartDialog } from './StartDialog'
import { PageHeader } from './PageHeader'
import { DataState } from './states/DataState'
import { screenState } from '../lib/screen-state'

type Props = {
  id: string
  api: CollectionsApi
  kits: readonly BrandKit[]
  onBack: () => void
  onOpenChat: (id: string) => void
}

/** One collection as a playlist-style grid in creation order, with its kit, brief and actions. */
export function CollectionPage({ id, api, kits, onBack, onOpenChat }: Props) {
  const gallery = useGallery()
  const { create } = useGenerations()
  const [dialog, setDialog] = useState<'edit' | 'start' | 'delete' | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [movingId, setMovingId] = useState<string | null>(null)
  const collection = api.collections.find((c) => c.id === id)
  const items = gallery.items
    .filter((i) => i.collectionId === id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const opened = items.find((i) => i.id === openId)
  const moving = items.find((i) => i.id === movingId)
  const kit = kits.find((k) => k.id === collection?.brandKitId)

  if (!collection) return <Text type="supporting">This collection no longer exists.</Text>
  if (opened)
    return (
      <GalleryDetailHost
        gallery={gallery}
        item={opened}
        onBack={() => setOpenId(null)}
        onOpenChat={onOpenChat}
      />
    )
  const kind = DESTINATIONS.find((d) => d.id === collection.destination)?.kind ?? 'video'

  return (
    <Stack gap={4}>
      <PageHeader
        title={collection.name}
        meta={
          <>
            <Badge label={collection.destinationLabel} />
            {kit && <Badge label={`Kit: ${kit.name}`} />}
            {kit && <ColorStrip colors={kit.colors} />}
            {collection.designBrief && <Badge label="Design brief set" />}
            <Text type="supporting">{itemCountLabel(items.length)}</Text>
          </>
        }
        actions={
          <>
            <Button label="Back" variant="ghost" onClick={onBack} />
            <Button label="Delete" variant="destructive" onClick={() => setDialog('delete')} />
            <Button label="Edit" onClick={() => setDialog('edit')} />
            <Button
              label="New in this collection"
              variant="primary"
              onClick={() => setDialog('start')}
            />
          </>
        }
      />
      <DataState
        state={screenState({
          isLoaded: gallery.isLoaded,
          error: gallery.error,
          count: items.length,
        })}
        error={gallery.error}
        onRetry={() => void gallery.retry()}
        empty={{
          title: 'Nothing here yet',
          description: 'Start the first item of this collection.',
          actions: (
            <Button
              label="New in this collection"
              variant="primary"
              onClick={() => setDialog('start')}
            />
          ),
        }}
      >
        <Grid columns={{ minWidth: 280, repeat: 'fill' }} gap={4}>
          {items.map((item) => (
            <Stack key={item.id} gap={2}>
              <GalleryCard item={item} onOpen={() => setOpenId(item.id)} />
              <Button
                label="Move to collection"
                variant="ghost"
                size="sm"
                onClick={() => setMovingId(item.id)}
              />
            </Stack>
          ))}
        </Grid>
      </DataState>
      {dialog === 'edit' && (
        <CollectionDialog
          initial={collection}
          kits={kits}
          onClose={() => setDialog(null)}
          onSave={async (input) => void (await api.update(id, input))}
        />
      )}
      {dialog === 'delete' && (
        <CollectionDeleteHost
          id={id}
          name={collection.name}
          itemCount={items.length}
          api={api}
          onCancel={() => setDialog(null)}
          onDeleted={onBack}
        />
      )}
      {moving && (
        <MoveToCollectionDialog
          item={moving}
          collections={api.collections}
          onClose={() => setMovingId(null)}
          onMove={async (collectionId) => {
            await api.move(moving.id, collectionId)
            await gallery.reload()
          }}
        />
      )}
      <StartDialog
        isOpen={dialog === 'start'}
        collection={collection}
        onClose={() => setDialog(null)}
        onCreate={(destination, designBrief, collectionId) =>
          create(kind, destination, undefined, designBrief, collectionId)
        }
        onCreated={(g) => {
          void api.reload()
          onOpenChat(g.id)
        }}
      />
    </Stack>
  )
}
