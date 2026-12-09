import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { RadioList, RadioListItem } from '@astryxdesign/core/RadioList'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { ItemsChoice } from '@shared/collection'
import { deleteCollectionPrompt } from '../lib/collection-view'
import { AppModal } from './AppModal'

type Props = {
  name: string
  itemCount: number
  onCancel: () => void
  onConfirm: (items: ItemsChoice) => Promise<void>
}

/** States how many items the collection has and asks what happens to them; the safe choice is the default. */
export function CollectionDeleteDialog({ name, itemCount, onCancel, onConfirm }: Props) {
  const prompt = deleteCollectionPrompt(name, itemCount)
  const [choice, setChoice] = useState<ItemsChoice>('keep')
  const [error, setError] = useState('')
  const [isBusy, setBusy] = useState(false)

  const confirm = async () => {
    setBusy(true)
    try {
      await onConfirm(choice)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete the collection.')
    } finally {
      setBusy(false)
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
          <Button
            label="Delete"
            variant="destructive"
            isLoading={isBusy}
            onClick={() => void confirm()}
          />
        </>
      }
    >
      <Stack gap={4}>
        <Text>{prompt.body}</Text>
        {prompt.hasItems && (
          <RadioList
            label="Items"
            value={choice}
            onChange={(v) => {
              const parsed = ItemsChoice.safeParse(v)
              if (parsed.success) setChoice(parsed.data)
            }}
          >
            <RadioListItem value="keep" label={prompt.keep} />
            <RadioListItem value="trash" label={prompt.trash} />
          </RadioList>
        )}
        {error && <Text type="supporting">{error}</Text>}
      </Stack>
    </AppModal>
  )
}
