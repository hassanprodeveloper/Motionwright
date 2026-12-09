import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { titleProblem } from '../lib/gallery-view'
import { AppModal } from './AppModal'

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
    <AppModal
      isOpen={isOpen}
      onClose={onCancel}
      title="Rename"
      footer={
        <>
          <Button label="Cancel" variant="ghost" onClick={onCancel} />
          <Button
            label="Save"
            variant="primary"
            isDisabled={problem !== undefined}
            isLoading={isBusy}
            onClick={() => void save()}
          />
        </>
      }
    >
      <Stack gap={4}>
        <TextInput
          label="Name"
          value={title}
          onChange={setTitle}
          onEnter={() => !problem && void save()}
        />
        {(problem || error) && <Text type="supporting">{error || problem}</Text>}
      </Stack>
    </AppModal>
  )
}
