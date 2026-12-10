import type { ReactElement } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { HStack } from '@astryxdesign/core/HStack'
import { Heading } from '@astryxdesign/core/Heading'
import { List, ListItem } from '@astryxdesign/core/List'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { TrashItem } from '@shared/assets/storage'
import { TRASH_DAYS } from '@shared/assets/storage'
import { trashRows } from '../../lib/storage/storage-view'

/** The trash: one row per item with its kind, age and days left, Restore and Delete now; "Empty trash". */
export function TrashSection(props: {
  trash: readonly TrashItem[]
  now: Date
  onRestore: (trashId: string) => void
  onEmptyTrash: (trashId?: string) => void
}): ReactElement {
  const rows = trashRows(props.trash, props.now)
  return (
    <VStack gap={2}>
      <HStack gap={2} hAlign="between" vAlign="center">
        <Heading level={2}>Trash</Heading>
        <Button
          label="Empty trash"
          variant="destructive"
          isDisabled={rows.length === 0}
          onClick={() => props.onEmptyTrash()}
        />
      </HStack>
      <Text type="supporting" color="secondary">
        Deleted things stay here for {String(TRASH_DAYS)} days, then they are removed for good.
      </Text>
      {rows.length === 0 ? (
        <EmptyState title="Trash is empty" isCompact />
      ) : (
        <List hasDividers>
          {rows.map((r) => (
            <ListItem
              key={r.id}
              label={r.name}
              description={`${r.kindLabel} · ${r.detail}`}
              endContent={
                <HStack gap={1}>
                  <Button
                    label="Restore"
                    isDisabled={!r.canRestore}
                    onClick={() => props.onRestore(r.id)}
                  />
                  <Button
                    label="Delete now"
                    variant="ghost"
                    onClick={() => props.onEmptyTrash(r.id)}
                  />
                </HStack>
              }
            />
          ))}
        </List>
      )}
    </VStack>
  )
}
