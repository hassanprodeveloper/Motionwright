import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { Heading } from '@astryxdesign/core/Heading'
import { List, ListItem } from '@astryxdesign/core/List'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { GalleryItem } from '@shared/gallery'
import { deletePrompt } from '../lib/gallery-view'

type Props = {
  item: GalleryItem
  isOpen: boolean
  onCancel: () => void
  onConfirm: () => Promise<void>
}

/** Asks before moving a generation to the trash and lists what depends on it (ADR 0009). */
export function DeleteDialog({ item, isOpen, onCancel, onConfirm }: Props) {
  const [isBusy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const prompt = deletePrompt(item)

  const confirm = async () => {
    setBusy(true)
    setError('')
    try {
      await onConfirm()
    } catch {
      setError('Could not delete. Wait for the current work to finish and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog isOpen={isOpen} onOpenChange={(open) => !open && onCancel()}>
      <Stack gap={4}>
        <Heading level={2}>{prompt.title}</Heading>
        <Text>{prompt.body}</Text>
        {prompt.dependents.length > 0 && (
          <List hasDividers>
            {prompt.dependents.map((d) => (
              <ListItem key={d} label={d} />
            ))}
          </List>
        )}
        {error && <Text type="supporting">{error}</Text>}
        <Stack direction="horizontal" gap={2}>
          <Button label="Cancel" variant="ghost" onClick={onCancel} />
          <Button
            label="Delete"
            variant="destructive"
            isLoading={isBusy}
            onClick={() => void confirm()}
          />
        </Stack>
      </Stack>
    </Dialog>
  )
}
