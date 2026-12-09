import { useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { TrashItem, TrashKind } from '@shared/storage'
import { expiryLabel, formatSize } from '../lib/storage-view'
import { EmptyState } from './states/EmptyState'

const KIND: Record<TrashKind, string> = {
  generation: 'Video',
  'version-set': 'Old versions',
  library: 'Library item',
  'brand-kit': 'Brand kit',
  collection: 'Collection',
}

type Props = {
  items: TrashItem[]
  onRestore: (id: string) => void
  onEmpty: (id?: string) => void
}

/** Deleted items stay 14 days, then the trash empties itself. */
export function StorageTrash({ items, onRestore, onEmpty }: Props) {
  const [now] = useState(() => Date.now())
  return (
    <Card>
      <Stack gap={3}>
        <Stack direction="horizontal" gap={3}>
          <Heading level={2}>Trash</Heading>
          <Button label="Empty trash" isDisabled={items.length === 0} onClick={() => onEmpty()} />
        </Stack>
        <Text type="supporting">
          Deleted items come back from here for 14 days, then they are removed.
        </Text>
        {items.length === 0 && (
          <EmptyState
            title="The trash is empty"
            description="Deleted items wait here for 14 days."
            isCompact
          />
        )}
        {items.map((item) => (
          <Stack key={item.id} gap={1}>
            <Stack direction="horizontal" gap={2}>
              <Text weight="semibold">{item.name}</Text>
              <Badge label={KIND[item.kind]} />
              <Button
                label="Restore"
                size="sm"
                isDisabled={!item.restorable}
                onClick={() => onRestore(item.id)}
              />
              <Button
                label="Delete now"
                size="sm"
                variant="ghost"
                onClick={() => onEmpty(item.id)}
              />
            </Stack>
            <Text type="supporting">
              {formatSize(item.bytes)} · {expiryLabel(item.expiresAt, now)}
            </Text>
            {!item.restorable && item.reason && <Text type="supporting">{item.reason}</Text>}
          </Stack>
        ))}
      </Stack>
    </Card>
  )
}
