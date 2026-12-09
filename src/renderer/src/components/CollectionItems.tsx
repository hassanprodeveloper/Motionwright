import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Stack } from '@astryxdesign/core/Stack'
import type { GalleryItem } from '@shared/gallery'
import { screenState } from '../lib/screen-state'
import type { useGallery } from '../lib/use-gallery'
import { GalleryCard } from './GalleryCard'
import { DataState } from './states/DataState'

type Props = {
  gallery: ReturnType<typeof useGallery>
  items: readonly GalleryItem[]
  onNew: () => void
  onOpen: (id: string) => void
  onMove: (id: string) => void
}

/** The items of one collection, with loading, error and empty states. */
export function CollectionItems({ gallery, items, onNew, onOpen, onMove }: Props) {
  return (
    <DataState
      state={screenState({ isLoaded: gallery.isLoaded, error: gallery.error, count: items.length })}
      error={gallery.error}
      onRetry={() => void gallery.retry()}
      empty={{
        title: 'Nothing here yet',
        description: 'Start the first item of this collection.',
        actions: <Button label="New in this collection" variant="primary" onClick={onNew} />,
      }}
    >
      <Grid columns={{ minWidth: 280, repeat: 'fill' }} gap={4}>
        {items.map((item) => (
          <Stack key={item.id} gap={2}>
            <GalleryCard item={item} onOpen={() => onOpen(item.id)} />
            <Button
              label="Move to collection"
              variant="ghost"
              size="sm"
              onClick={() => onMove(item.id)}
            />
          </Stack>
        ))}
      </Grid>
    </DataState>
  )
}
