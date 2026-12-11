import { useState } from 'react'
import type { ReactElement } from 'react'
import { AlertDialog } from '@astryxdesign/core/AlertDialog'
import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { HStack } from '@astryxdesign/core/HStack'
import { Heading } from '@astryxdesign/core/Heading'
import { Selector } from '@astryxdesign/core/Selector'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { CollectionSummary } from '@shared/assets/collections'
import type { GalleryItem } from '@shared/assets/gallery'
import { deletePrompt, titleProblem } from '../../lib/gallery/gallery-view'
import { NamePrompt } from './NamePrompt'

export type GalleryAction = 'rename' | 'delete' | 'collect'

export type GalleryDialogsProps = {
  pending: { action: GalleryAction; item: GalleryItem } | undefined
  collections: readonly CollectionSummary[]
  onRename: (item: GalleryItem, title: string) => void
  onDelete: (item: GalleryItem) => void
  onCollect: (item: GalleryItem, collectionId: string) => void
  onClose: () => void
}

function CollectPrompt(props: {
  item: GalleryItem
  collections: readonly CollectionSummary[]
  onPick: (collectionId: string) => void
  onClose: () => void
}): ReactElement {
  const [choice, setChoice] = useState<string | undefined>(props.collections[0]?.id)
  const options = props.collections.map((c) => ({ value: c.id, label: c.name }))
  return (
    <Dialog isOpen onOpenChange={(open) => !open && props.onClose()} purpose="form">
      <VStack gap={3} padding={4}>
        <Heading level={2}>Add to a collection</Heading>
        {options.length ? (
          <Selector
            label="Collection"
            options={options}
            value={choice}
            onChange={(v) => setChoice(v)}
          />
        ) : (
          <Text color="secondary">Make a collection on the Collections page first.</Text>
        )}
        <HStack gap={2} hAlign="end">
          <Button label="Cancel" onClick={props.onClose} />
          <Button
            label="Add"
            variant="primary"
            isDisabled={!choice}
            onClick={() => {
              if (choice) props.onPick(choice)
              props.onClose()
            }}
          />
        </HStack>
      </VStack>
    </Dialog>
  )
}

/** The rename, delete and add-to-collection dialogs of the Gallery. */
export function GalleryDialogs(props: GalleryDialogsProps): ReactElement | null {
  const { pending, onClose } = props
  if (!pending) return null
  const { item } = pending
  if (pending.action === 'rename')
    return (
      <NamePrompt
        isOpen
        title="Rename output"
        label="Title"
        initial={item.title}
        actionLabel="Rename"
        problem={titleProblem}
        onSave={(title) => props.onRename(item, title)}
        onClose={onClose}
      />
    )
  if (pending.action === 'collect')
    return (
      <CollectPrompt
        item={item}
        collections={props.collections}
        onPick={(id) => props.onCollect(item, id)}
        onClose={onClose}
      />
    )
  const names = props.collections.filter((c) => item.collectionIds.includes(c.id))
  const prompt = deletePrompt(
    item,
    names.map((c) => c.name),
  )
  return (
    <AlertDialog
      isOpen
      onOpenChange={(open) => !open && onClose()}
      title={prompt.title}
      description={prompt.body}
      actionLabel="Delete"
      onAction={() => {
        props.onDelete(item)
        onClose()
      }}
    />
  )
}
