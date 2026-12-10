import type { ReactElement } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { HStack } from '@astryxdesign/core/HStack'
import { Heading } from '@astryxdesign/core/Heading'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { CollectionSummary, ItemsChoice } from '@shared/assets/collections'
import { TRASH_DAYS } from '@shared/assets/storage'
import { deleteCollectionPrompt } from './collections-view'

/** Delete a collection: keep its outputs or move them to the trash too; one confirm when it is empty. */
export function DeleteCollection(props: {
  collection: CollectionSummary
  onDelete: (items: ItemsChoice) => void
  onClose: () => void
}): ReactElement {
  const prompt = deleteCollectionPrompt(props.collection)
  const pick = (items: ItemsChoice): void => {
    props.onDelete(items)
    props.onClose()
  }
  return (
    <Dialog isOpen onOpenChange={(open) => !open && props.onClose()}>
      <VStack gap={3} padding={4}>
        <Heading level={2}>{prompt.title}</Heading>
        <Text color="secondary">
          The collection moves to the trash for {String(TRASH_DAYS)} days; you can restore it from
          Storage.
        </Text>
        <HStack gap={2} hAlign="end" wrap="wrap">
          <Button label="Cancel" onClick={props.onClose} />
          {prompt.choices.length ? (
            prompt.choices.map((c) => (
              <Button
                key={c.value}
                label={c.label}
                variant={c.value === 'trash' ? 'destructive' : 'primary'}
                onClick={() => pick(c.value)}
              />
            ))
          ) : (
            <Button label="Delete" variant="destructive" onClick={() => pick('keep')} />
          )}
        </HStack>
      </VStack>
    </Dialog>
  )
}
