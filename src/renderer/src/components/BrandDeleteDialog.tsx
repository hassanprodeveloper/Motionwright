import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { deleteBrandPrompt } from '../lib/brand-view'

type Props = {
  name: string
  count: number
  collections?: number
  onCancel: () => void
  onConfirm: () => Promise<void>
}

/** Says how many generations use the kit and that they keep their own copy, then deletes to the trash. */
export function BrandDeleteDialog({ name, count, collections = 0, onCancel, onConfirm }: Props) {
  const [error, setError] = useState('')
  const prompt = deleteBrandPrompt(name, count, collections)
  const confirm = async () => {
    try {
      await onConfirm()
    } catch {
      setError('Could not delete. Try again.')
    }
  }
  return (
    <Dialog isOpen onOpenChange={(open) => !open && onCancel()}>
      <Stack gap={4}>
        <Heading level={2}>{prompt.title}</Heading>
        <Text>{prompt.body}</Text>
        {error && <Text type="supporting">{error}</Text>}
        <Stack direction="horizontal" gap={2}>
          <Button label="Cancel" variant="ghost" onClick={onCancel} />
          <Button label="Delete" variant="destructive" onClick={() => void confirm()} />
        </Stack>
      </Stack>
    </Dialog>
  )
}
