import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { useToast } from '@astryxdesign/core/Toast'
import type { GalleryItem } from '@shared/gallery'
import { DeleteDialog } from './DeleteDialog'
import { RenameDialog } from './RenameDialog'

type Props = {
  item: GalleryItem
  /** The version to export; the current one when omitted. */
  versionId?: string
  onRename: (title: string) => Promise<void>
  onExport: (versionId?: string) => Promise<boolean>
  onDelete: () => Promise<void>
}

/** Rename, Export and Delete for one generation, each with its own dialog or notice. */
export function GalleryActions({ item, versionId, onRename, onExport, onDelete }: Props) {
  const [dialog, setDialog] = useState<'rename' | 'delete' | null>(null)
  const toast = useToast()
  const close = () => setDialog(null)

  const exportIt = async () => {
    try {
      if (await onExport(versionId)) toast({ body: 'Saved.' })
    } catch {
      toast({ body: 'Could not export. There may be no video yet.', type: 'error' })
    }
  }

  return (
    <Stack direction="horizontal" gap={2}>
      <Button label="Rename" onClick={() => setDialog('rename')} />
      <Button label="Export" isDisabled={!item.currentVersionId} onClick={() => void exportIt()} />
      <Button label="Delete" variant="destructive" onClick={() => setDialog('delete')} />
      <RenameDialog
        key={item.title}
        isOpen={dialog === 'rename'}
        initialTitle={item.title}
        onCancel={close}
        onSave={async (title) => {
          await onRename(title)
          close()
        }}
      />
      <DeleteDialog
        item={item}
        isOpen={dialog === 'delete'}
        onCancel={close}
        onConfirm={async () => {
          await onDelete()
          close()
        }}
      />
    </Stack>
  )
}
