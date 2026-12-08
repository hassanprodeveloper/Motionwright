import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { titleProblem } from '../lib/gallery-view'

type Props = {
  isOpen: boolean
  initialTitle: string
  onCancel: () => void
  onSave: (title: string) => Promise<void>
}

export function RenameDialog({ isOpen, initialTitle, onCancel, onSave }: Props) {
  const [title, setTitle] = useState(initialTitle)
  const [isBusy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const problem = titleProblem(title)

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      await onSave(title.trim())
    } catch {
      setError('Could not rename. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog isOpen={isOpen} onOpenChange={(open) => !open && onCancel()}>
      <Stack gap={4}>
        <Heading level={2}>Rename</Heading>
        <TextInput
          label="Name"
          value={title}
          onChange={setTitle}
          onEnter={() => !problem && void save()}
        />
        {(problem || error) && <Text type="supporting">{error || problem}</Text>}
        <Stack direction="horizontal" gap={2}>
          <Button label="Cancel" variant="ghost" onClick={onCancel} />
          <Button
            label="Save"
            variant="primary"
            isDisabled={problem !== undefined}
            isLoading={isBusy}
            onClick={() => void save()}
          />
        </Stack>
      </Stack>
    </Dialog>
  )
}
