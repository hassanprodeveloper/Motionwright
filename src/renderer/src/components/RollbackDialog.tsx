import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

type Props = {
  prompt: { title: string; body: string } | undefined
  onCancel: () => void
  onConfirm: () => Promise<void>
}

export function RollbackDialog({ prompt, onCancel, onConfirm }: Props) {
  const [isBusy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const confirm = async () => {
    setBusy(true)
    setError('')
    try {
      await onConfirm()
    } catch {
      setError('Roll back failed. Wait for the current work to finish and try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog isOpen={prompt !== undefined} onOpenChange={(open) => !open && onCancel()}>
      <Stack gap={4}>
        <Heading level={2}>{prompt?.title ?? ''}</Heading>
        <Text>{prompt?.body ?? ''}</Text>
        {error && <Text type="supporting">{error}</Text>}
        <Stack direction="horizontal" gap={2}>
          <Button label="Cancel" variant="ghost" onClick={onCancel} />
          <Button
            label="Roll back"
            variant="destructive"
            isLoading={isBusy}
            onClick={() => void confirm()}
          />
        </Stack>
      </Stack>
    </Dialog>
  )
}
