import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { AppModal } from './AppModal'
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
    <AppModal
      isOpen
      onClose={onCancel}
      title="Rename"
      footer={
        <>
          <Button label="Cancel" variant="ghost" onClick={onCancel} />
          <Button
            label="Save"
            variant="primary"
            isDisabled={problem !== undefined}
            onClick={() => void save()}
          />
        </>
      }
    >
      <Stack gap={4}>
        <TextInput label="Name" value={name} onChange={setName} />
        {(problem || error) && <Text type="supporting">{error || problem}</Text>}
      </Stack>
    </AppModal>
  )
}

type DeleteProps = {
  name: string
  count: number
  /** Overrides the voices and music wording (the Reference media library has its own). */
  prompt?: { title: string; body: string }
  onCancel: () => void
  onConfirm: () => Promise<void>
}

export function DeleteEntryDialog({
  name,
  count,
  prompt: custom,
  onCancel,
  onConfirm,
}: DeleteProps) {
  const [error, setError] = useState('')
  const prompt = custom ?? deleteLibraryPrompt(name, count)
  const confirm = async () => {
    try {
      await onConfirm()
    } catch {
      setError('Could not delete. Try again.')
    }
  }
  return (
    <AppModal
      isOpen
      onClose={onCancel}
      title={prompt.title}
      footer={
        <>
          <Button label="Cancel" variant="ghost" onClick={onCancel} />
          <Button label="Delete" variant="destructive" onClick={() => void confirm()} />
        </>
      }
    >
      <Stack gap={4}>
        <Text>{prompt.body}</Text>
        {error && <Text type="supporting">{error}</Text>}
      </Stack>
    </AppModal>
  )
}
