import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Selector } from '@astryxdesign/core/Selector'
import { Stack } from '@astryxdesign/core/Stack'
import { ToggleButton } from '@astryxdesign/core/ToggleButton'
import type { Kind } from '@shared/generation'
import { DESTINATIONS } from '@shared/generation'
import { collectionFilterOptions, filterByCollection } from '../lib/collection-view'
import { filterByKind, kindsWithItems } from '../lib/gallery-view'
import { kindLabel } from '../lib/start-view'
import { useCollections } from '../lib/use-collections'
import { useGallery } from '../lib/use-gallery'
import { useGenerations } from '../lib/use-generations'
import { GalleryCard } from './GalleryCard'
import { GalleryDetailHost } from './GalleryDetailHost'
import { MoveToCollectionDialog } from './MoveToCollectionDialog'
import { StartDialog } from './StartDialog'
import { PageHeader } from './PageHeader'
import { DataState } from './states/DataState'
import { screenState } from '../lib/screen-state'

/** Everything the user made: one card per generation, with its current version. */
export function GalleryPage({ onOpenChat }: { onOpenChat: (id: string) => void }) {
  const gallery = useGallery()
  const { create } = useGenerations()
  const collections = useCollections()
  const [kind, setKind] = useState<Kind | 'all'>('all')
  const [collectionFilter, setCollectionFilter] = useState('all')
  const [isStarting, setStarting] = useState(false)
  const [isMoving, setMoving] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const kinds = kindsWithItems(gallery.items)
  const collectionOptions = collectionFilterOptions(gallery.items)
  const shown = filterByCollection(filterByKind(gallery.items, kind), collectionFilter)
  const opened = gallery.items.find((i) => i.id === openId)

  if (opened)
    return (
      <>
        <GalleryDetailHost
          gallery={gallery}
          item={opened}
          onBack={() => setOpenId(null)}
          onOpenChat={onOpenChat}
          onMove={() => setMoving(true)}
        />
        {isMoving && (
          <MoveToCollectionDialog
            item={opened}
            collections={collections.collections}
            onClose={() => setMoving(false)}
            onMove={async (collectionId) => {
              await collections.move(opened.id, collectionId)
              await gallery.reload()
            }}
          />
        )}
      </>
    )

  return (
    <Stack gap={4}>
      <PageHeader
        title="Gallery"
        actions={
          <Button label="New generation" variant="primary" onClick={() => setStarting(true)} />
        }
      />
      <DataState
        state={screenState({
          isLoaded: gallery.isLoaded,
          error: gallery.error,
          count: gallery.items.length,
        })}
        error={gallery.error}
        onRetry={() => void gallery.retry()}
        empty={{
          title: 'Nothing here yet',
          description: 'Everything you make will show up here.',
          actions: (
            <Button label="New generation" variant="primary" onClick={() => setStarting(true)} />
          ),
        }}
      >
        {kinds.length > 0 && (
          <Stack direction="horizontal" gap={2}>
            <ToggleButton
              label="All"
              isPressed={kind === 'all'}
              onPressedChange={() => setKind('all')}
            />
            {kinds.map((k) => (
              <ToggleButton
                key={k}
                label={kindLabel(k)}
                isPressed={kind === k}
                onPressedChange={() => setKind(k)}
              />
            ))}
          </Stack>
        )}
        {collectionOptions.length > 0 && (
          <Selector
            label="Collection"
            options={[
              { value: 'all', label: 'All items' },
              { value: 'none', label: 'One-offs (no collection)' },
              ...collectionOptions.map((o) => ({ value: o.id, label: o.name })),
            ]}
            value={collectionFilter}
            onChange={(v) => setCollectionFilter(v ?? 'all')}
          />
        )}
        <Grid columns={{ minWidth: 280, repeat: 'fill' }} gap={4}>
          {shown.map((item) => (
            <GalleryCard key={item.id} item={item} onOpen={() => setOpenId(item.id)} />
          ))}
        </Grid>
      </DataState>
      <StartDialog
        isOpen={isStarting}
        onClose={() => setStarting(false)}
        collections={collections.collections}
        onCreate={(destination, designBrief, collectionId) =>
          create(
            DESTINATIONS.find((d) => d.id === destination)!.kind,
            destination,
            undefined,
            designBrief,
            collectionId,
          )
        }
        onCreated={(g) => onOpenChat(g.id)}
      />
    </Stack>
  )
}
