import { useState } from 'react'
import type { ReactElement } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { ClickableCard } from '@astryxdesign/core/ClickableCard'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack } from '@astryxdesign/core/HStack'
import { MoreMenu } from '@astryxdesign/core/MoreMenu'
import { Text } from '@astryxdesign/core/Text'
import { Thumbnail } from '@astryxdesign/core/Thumbnail'
import { VStack } from '@astryxdesign/core/VStack'
import type { CollectionSummary, ItemsChoice } from '@shared/assets/collections'
import { MAX_COLLECTIONS } from '@shared/assets/collections'
import { NamePrompt } from '../gallery/NamePrompt'
import { atLimit, itemCountLabel, nameProblem } from './collections-view'
import { DeleteCollection } from './DeleteCollection'

export type CollectionsPageProps = {
  collections: readonly CollectionSummary[]
  /** Opens the Gallery filtered to this collection. */
  onOpen: (id: string) => void
  onCreate: (name: string) => void
  onRename: (id: string, name: string) => void
  onDelete: (id: string, items: ItemsChoice) => void
}

type Pending =
  { action: 'create' } | { action: 'rename' | 'delete'; collection: CollectionSummary } | undefined

/**
 * Collections of outputs (PRD R8): a `Grid` of `ClickableCard`s with a 2x2 cover of `Thumbnail`s, the name
 * and `itemCountLabel`; "New collection" `Button` (disabled `atLimit`); rename and delete in a `MoreMenu`;
 * delete opens an `AlertDialog` built from `deleteCollectionPrompt`. `EmptyState` "No collections yet".
 */
export function CollectionsPage(props: CollectionsPageProps): ReactElement {
  const { collections } = props
  const [pending, setPending] = useState<Pending>()
  const close = (): void => setPending(undefined)
  const full = atLimit(collections)
  return (
    <VStack gap={4} padding={4}>
      <HStack gap={2} hAlign="between" vAlign="center">
        <Text type="supporting" color="secondary">
          {full
            ? `You have ${String(MAX_COLLECTIONS)} collections, the most there can be.`
            : 'Group outputs from any chat, for a channel or a campaign.'}
        </Text>
        <Button
          label="New collection"
          variant="primary"
          isDisabled={full}
          onClick={() => setPending({ action: 'create' })}
        />
      </HStack>
      {collections.length === 0 ? (
        <EmptyState
          title="No collections yet"
          description="Make one, then add outputs to it from the Gallery."
          actions={
            <Button
              label="New collection"
              variant="primary"
              onClick={() => setPending({ action: 'create' })}
            />
          }
        />
      ) : (
        <Grid columns={{ minWidth: 220, repeat: 'fill' }} gap={3}>
          {collections.map((c) => (
            <ClickableCard key={c.id} label={`Open ${c.name}`} onClick={() => props.onOpen(c.id)}>
              <VStack gap={2}>
                <Grid columns={2} gap={1}>
                  {c.coverUrls.map((url) => (
                    <Thumbnail key={url} src={url} alt="" />
                  ))}
                </Grid>
                <HStack gap={2} hAlign="between" vAlign="center">
                  <VStack gap={0.5}>
                    <Text weight="semibold">{c.name}</Text>
                    <Text type="supporting" color="secondary">
                      {itemCountLabel(c.itemCount)}
                    </Text>
                  </VStack>
                  <MoreMenu
                    label={`Actions for ${c.name}`}
                    items={[
                      {
                        label: 'Rename',
                        onClick: () => setPending({ action: 'rename', collection: c }),
                      },
                      {
                        label: 'Delete',
                        onClick: () => setPending({ action: 'delete', collection: c }),
                      },
                    ]}
                  />
                </HStack>
              </VStack>
            </ClickableCard>
          ))}
        </Grid>
      )}
      {pending?.action === 'create' ? (
        <NamePrompt
          isOpen
          title="New collection"
          label="Name"
          initial=""
          actionLabel="Create"
          problem={(name) => nameProblem(name, collections)}
          onSave={props.onCreate}
          onClose={close}
        />
      ) : null}
      {pending?.action === 'rename' ? (
        <NamePrompt
          isOpen
          title="Rename collection"
          label="Name"
          initial={pending.collection.name}
          actionLabel="Rename"
          problem={(name) => nameProblem(name, collections, pending.collection.id)}
          onSave={(name) => props.onRename(pending.collection.id, name)}
          onClose={close}
        />
      ) : null}
      {pending?.action === 'delete' ? (
        <DeleteCollection
          collection={pending.collection}
          onDelete={(items) => props.onDelete(pending.collection.id, items)}
          onClose={close}
        />
      ) : null}
    </VStack>
  )
}
