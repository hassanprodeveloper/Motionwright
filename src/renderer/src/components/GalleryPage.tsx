import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Stack } from '@astryxdesign/core/Stack'
import type { Kind } from '@shared/generation'
import { DESTINATIONS } from '@shared/generation'
import { collectionFilterOptions, filterByCollection } from '../lib/collection-view'
import { filterByKind, kindsWithItems, searchItems, sortItems } from '../lib/gallery-view'
import type { GallerySort } from '../lib/gallery-view'
import { useCollections } from '../lib/use-collections'
import { useGallery } from '../lib/use-gallery'
import { useGenerations } from '../lib/use-generations'
import { GalleryToolbar } from './GalleryToolbar'
import { EmptyState } from './states/EmptyState'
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
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<GallerySort>('newest')
  const [kind, setKind] = useState<Kind | 'all'>('all')
  const [collectionFilter, setCollectionFilter] = useState('all')
  const [isStarting, setStarting] = useState(false)
  const [isMoving, setMoving] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const kinds = kindsWithItems(gallery.items)
  const collectionOptions = collectionFilterOptions(gallery.items)
  const shown = sortItems(
    searchItems(filterByCollection(filterByKind(gallery.items, kind), collectionFilter), query),
    sort,
  )
  const clearFilters = () => {
    setQuery('')
    setKind('all')
    setCollectionFilter('all')
  }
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
        <GalleryToolbar
          query={query}
          onQuery={setQuery}
          kinds={kinds}
          kind={kind}
          onKind={setKind}
          collections={collectionOptions}
          collection={collectionFilter}
          onCollection={setCollectionFilter}
          sort={sort}
          onSort={setSort}
        />
        {shown.length === 0 && (
          <EmptyState
            title="No matches"
            description="Nothing in the Gallery fits this search and these filters."
            actions={<Button label="Clear search and filters" onClick={clearFilters} />}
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
