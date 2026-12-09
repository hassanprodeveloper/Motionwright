import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { ToggleButton } from '@astryxdesign/core/ToggleButton'
import { useToast } from '@astryxdesign/core/Toast'
import type { Kind } from '@shared/generation'
import { DESTINATIONS } from '@shared/generation'
import { filterByKind, kindsWithItems } from '../lib/gallery-view'
import { kindLabel } from '../lib/start-view'
import { useGallery } from '../lib/use-gallery'
import { useGenerations } from '../lib/use-generations'
import { GalleryCard } from './GalleryCard'
import { GalleryDetail } from './GalleryDetail'
import { StartDialog } from './StartDialog'

/** Everything the user made: one card per generation, with its current version. */
export function GalleryPage({ onOpenChat }: { onOpenChat: (id: string) => void }) {
  const gallery = useGallery()
  const toast = useToast()
  const { create } = useGenerations()
  const [kind, setKind] = useState<Kind | 'all'>('all')
  const [isStarting, setStarting] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const kinds = kindsWithItems(gallery.items)
  const shown = filterByKind(gallery.items, kind)
  const opened = gallery.items.find((i) => i.id === openId)

  if (opened)
    return (
      <GalleryDetail
        item={opened}
        onBack={() => setOpenId(null)}
        onContinue={() => onOpenChat(opened.id)}
        onChanged={() => void gallery.reload()}
        onRename={(title) => gallery.rename(opened.id, title)}
        onExport={(versionId) => gallery.exportVideo(opened.id, versionId)}
        onDelete={async () => {
          const trashId = await gallery.remove(opened.id)
          setOpenId(null)
          toast({
            body: `Deleted "${opened.title}".`,
            isAutoHide: true,
            autoHideDuration: 10_000,
            endContent: (
              <Button label="Undo" size="sm" onClick={() => void gallery.restore(trashId)} />
            ),
          })
        }}
      />
    )

  return (
    <Stack gap={4}>
      <Stack direction="horizontal" gap={3}>
        <Heading level={1}>Gallery</Heading>
        {gallery.items.length > 0 && (
          <Button label="New generation" variant="primary" onClick={() => setStarting(true)} />
        )}
      </Stack>
      {gallery.isLoaded && gallery.items.length === 0 && (
        <Stack gap={2} align="start">
          <Text type="supporting">Nothing here yet. Everything you make will show up here.</Text>
          <Button label="New generation" variant="primary" onClick={() => setStarting(true)} />
        </Stack>
      )}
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
      <Grid columns={{ minWidth: 280, repeat: 'fill' }} gap={4}>
        {shown.map((item) => (
          <GalleryCard key={item.id} item={item} onOpen={() => setOpenId(item.id)} />
        ))}
      </Grid>
      <StartDialog
        isOpen={isStarting}
        onClose={() => setStarting(false)}
        onCreate={(destination, designBrief) =>
          create(
            DESTINATIONS.find((d) => d.id === destination)!.kind,
            destination,
            undefined,
            designBrief,
          )
        }
        onCreated={(g) => onOpenChat(g.id)}
      />
    </Stack>
  )
}
