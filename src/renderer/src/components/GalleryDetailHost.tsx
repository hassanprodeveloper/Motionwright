import { Button } from '@astryxdesign/core/Button'
import { useToast } from '@astryxdesign/core/Toast'
import type { GalleryItem } from '@shared/gallery'
import type { useGallery } from '../lib/use-gallery'
import { GalleryDetail } from './GalleryDetail'

type Props = {
  gallery: ReturnType<typeof useGallery>
  item: GalleryItem
  onBack: () => void
  onOpenChat: (id: string) => void
  /** Opens the "Move to collection" dialog for this item. */
  onMove?: () => void
}

/** The detail page of one Gallery item with its rename, export and delete (with undo) wired to the list. */
export function GalleryDetailHost({ gallery, item, onBack, onOpenChat, onMove }: Props) {
  const toast = useToast()
  return (
    <GalleryDetail
      item={item}
      onBack={onBack}
      onContinue={() => onOpenChat(item.id)}
      onChanged={() => void gallery.reload()}
      onRename={(title) => gallery.rename(item.id, title)}
      onExport={(versionId) => gallery.exportVideo(item.id, versionId)}
      onMove={onMove}
      onDelete={async () => {
        const trashId = await gallery.remove(item.id)
        onBack()
        toast({
          body: `Deleted "${item.title}".`,
          isAutoHide: true,
          autoHideDuration: 10_000,
          endContent: (
            <Button label="Undo" size="sm" onClick={() => void gallery.restore(trashId)} />
          ),
        })
      }}
    />
  )
}
