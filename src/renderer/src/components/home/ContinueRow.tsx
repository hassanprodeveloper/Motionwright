import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import type { GalleryItem } from '@shared/gallery'
import { screenState } from '../../lib/screen-state'
import { GalleryCard } from '../GalleryCard'
import { DataState } from '../states/DataState'
import type { Load } from './load'

const RECENT = 4

type Props = {
  gallery: Load<readonly GalleryItem[]>
  onOpen: (id: string) => void
  onOpenGallery: () => void
  onStart: () => void
}

/** The latest generations. A card opens its chat, the same page the Gallery's "Continue in chat" opens. */
export function ContinueRow({ gallery, onOpen, onOpenGallery, onStart }: Props) {
  const recent = [...gallery.data]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, RECENT)
  return (
    <Stack gap={3}>
      <Stack direction="horizontal" hAlign="between" vAlign="center">
        <Heading level={2}>Continue</Heading>
        <Button label="Open gallery" size="sm" onClick={onOpenGallery} />
      </Stack>
      <DataState
        state={screenState({
          isLoaded: gallery.isLoaded,
          error: gallery.error,
          count: recent.length,
        })}
        error={gallery.error}
        onRetry={gallery.retry}
        rows={2}
        empty={{
          title: 'Nothing yet',
          description: 'Start a generation and it shows up here.',
          actions: <Button label="New generation" variant="primary" onClick={onStart} />,
          isCompact: true,
        }}
      >
        <Grid columns={{ minWidth: 240, repeat: 'fill' }} gap={4}>
          {recent.map((item) => (
            <GalleryCard key={item.id} item={item} onOpen={() => onOpen(item.id)} />
          ))}
        </Grid>
      </DataState>
    </Stack>
  )
}
