import type { MediaEntry } from '@shared/media-library'
import { mediaBulkDeletePrompt, mediaDeletePrompt } from '../lib/media-view'
import type { MediaLibraryData } from '../lib/use-media'
import { DeleteEntryDialog, RenameEntryDialog } from './LibraryDialogs'

export type MediaDeleting = { entries: MediaEntry[]; count: number }

type Props = {
  data: MediaLibraryData
  renaming: MediaEntry | undefined
  deleting: MediaDeleting | undefined
  onClose: () => void
  /** Called with the ids that were deleted, so the selection can drop them. */
  onDeleted: (ids: string[]) => void
}

/** The rename dialog and the (single or bulk) delete dialog of the Reference media library. */
export function MediaDialogs({ data, renaming, deleting, onClose, onDeleted }: Props) {
  const only = deleting?.entries.length === 1 ? deleting.entries[0] : undefined
  return (
    <>
      {renaming && (
        <RenameEntryDialog
          initialName={renaming.name}
          onCancel={onClose}
          onSave={async (name) => {
            await data.rename(renaming.id, name)
            onClose()
          }}
        />
      )}
      {deleting && (
        <DeleteEntryDialog
          name={only?.name ?? `${String(deleting.entries.length)} images`}
          count={deleting.count}
          prompt={
            only
              ? mediaDeletePrompt(only.name, deleting.count)
              : mediaBulkDeletePrompt(deleting.entries.length, deleting.count)
          }
          onCancel={onClose}
          onConfirm={async () => {
            const ids = deleting.entries.map((e) => e.id)
            await data.removeMany(ids)
            onDeleted(ids)
            onClose()
          }}
        />
      )}
    </>
  )
}
