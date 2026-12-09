import { useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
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
      <Stack direction="horizontal" gap={2}>
        <Button label="Back" variant="ghost" size="sm" onClick={onBack} />
        <Heading level={1}>{collection.name}</Heading>
      </Stack>
      <Stack direction="horizontal" gap={2}>
        <Badge label={collection.destinationLabel} />
        {kit && <Badge label={`Kit: ${kit.name}`} />}
        {kit && <ColorStrip colors={kit.colors} />}
        {collection.designBrief && <Badge label="Design brief set" />}
        <Text type="supporting">{itemCountLabel(items.length)}</Text>
      </Stack>
      <Stack direction="horizontal" gap={2}>
        <Button
          label="New in this collection"
          variant="primary"
          onClick={() => setDialog('start')}
        />
        <Button label="Edit" onClick={() => setDialog('edit')} />
        <Button label="Delete" variant="destructive" onClick={() => setDialog('delete')} />
      </Stack>
      {gallery.isLoaded && items.length === 0 && (
        <Text type="supporting">Nothing here yet. Start the first item of this collection.</Text>
      )}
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
