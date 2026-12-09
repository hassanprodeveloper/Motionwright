import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { StorageUsage } from '@shared/storage'
import { formatSize } from '../lib/storage-view'
import { EmptyState } from './states/EmptyState'

type Props = {
  generations: StorageUsage['generations']
  onClear: (ids: string[] | 'all') => void
}

/** Space per generation, with "Clear history" that keeps the current version. */
export function StorageGenerations({ generations, onClear }: Props) {
  const withHistory = generations.filter((g) => g.history > 0)
  return (
    <Card>
      <Stack gap={3}>
        <Stack direction="horizontal" gap={3}>
          <Heading level={2}>Videos and version history</Heading>
          <Button
            label="Clear all history"
            isDisabled={withHistory.length === 0}
            onClick={() => onClear('all')}
          />
        </Stack>
        <Text type="supporting">
          Clearing history keeps each current version and deletes the older ones.
        </Text>
        {generations.length === 0 && (
          <EmptyState
            title="No videos yet"
            description="Space used by your generations appears here."
            isCompact
          />
        )}
        {generations.map((g) => (
          <Stack key={g.id} direction="horizontal" gap={3}>
            <Stack gap={1}>
              <Text weight="semibold">{g.title}</Text>
              <Text type="supporting">
                Current {formatSize(g.outputs)} · history {formatSize(g.history)}
              </Text>
            </Stack>
            <Button
              label="Clear history"
              size="sm"
              isDisabled={g.history === 0}
              onClick={() => onClear([g.id])}
            />
          </Stack>
        ))}
      </Stack>
    </Card>
  )
}
