import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { deleteLibraryPrompt, nameProblem } from '../lib/library-view'

type RenameProps = {
  initialName: string
  onCancel: () => void
  onSave: (name: string) => Promise<void>
}

export function RenameEntryDialog({ initialName, onCancel, onSave }: RenameProps) {
  const [name, setName] = useState(initialName)
  const [error, setError] = useState('')
  const problem = nameProblem(name)
  const save = async () => {
    try {
      await onSave(name.trim())
    } catch {
      setError('Could not rename. Try again.')
    }
  }
  return (
    <Dialog isOpen onOpenChange={(open) => !open && onCancel()}>
      <Stack gap={4}>
        <Heading level={2}>Rename</Heading>
        <TextInput label="Name" value={name} onChange={setName} />
        {(problem || error) && <Text type="supporting">{error || problem}</Text>}
        <Stack direction="horizontal" gap={2}>
          <Button label="Cancel" variant="ghost" onClick={onCancel} />
          <Button
            label="Save"
            variant="primary"
            isDisabled={problem !== undefined}
            onClick={() => void save()}
          />
        </Stack>
      </Stack>
    </Dialog>
  )
}

type DeleteProps = {
  name: string
  count: number
  onCancel: () => void
  onConfirm: () => Promise<void>
}

export function DeleteEntryDialog({ name, count, onCancel, onConfirm }: DeleteProps) {
  const [error, setError] = useState('')
  const prompt = deleteLibraryPrompt(name, count)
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
