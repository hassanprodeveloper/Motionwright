import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { Heading } from '@astryxdesign/core/Heading'
import { RadioList, RadioListItem } from '@astryxdesign/core/RadioList'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { CollectionSummary } from '@shared/collection'
import type { GalleryItem } from '@shared/gallery'
import { moveChoices } from '../lib/collection-view'

const NONE = '__none__'

type Props = {
  item: GalleryItem
  collections: readonly CollectionSummary[]
  onClose: () => void
  onMove: (collectionId: string | null) => Promise<void>
}

/** Moves one item into a collection with the same destination, or out of its collection. Only `collectionId` changes. */
export function MoveToCollectionDialog({ item, collections, onClose, onMove }: Props) {
  const choices = moveChoices(collections, item)
  const [picked, setPicked] = useState('')
  const [error, setError] = useState('')
  const [isBusy, setBusy] = useState(false)

  const move = async () => {
    setBusy(true)
    try {
      await onMove(picked === NONE ? null : picked)
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not move it.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog isOpen onOpenChange={(open) => !open && onClose()}>
      <Stack gap={4}>
        <Heading level={2}>Move to collection</Heading>
        <Text type="supporting">
          Only the collection changes. &quot;{item.title}&quot; keeps its own brand kit and design
          brief.
        </Text>
        {choices.reason && !choices.canRemove && <Text type="supporting">{choices.reason}</Text>}
        {(choices.collections.length > 0 || choices.canRemove) && (
          <RadioList label="Collection" value={picked} onChange={setPicked}>
            {choices.collections.map((c) => (
              <RadioListItem
                key={c.id}
                value={c.id}
                label={c.name}
                description={c.destinationLabel}
              />
            ))}
            {choices.canRemove && <RadioListItem value={NONE} label="No collection" />}
          </RadioList>
        )}
        {choices.reason && choices.canRemove && <Text type="supporting">{choices.reason}</Text>}
        {error && <Text type="supporting">{error}</Text>}
        <Stack direction="horizontal" gap={2}>
          <Button label="Cancel" variant="ghost" onClick={onClose} />
          <Button
            label="Move"
            variant="primary"
            isDisabled={picked === ''}
            isLoading={isBusy}
            onClick={() => void move()}
          />
        </Stack>
      </Stack>
    </Dialog>
  )
}
