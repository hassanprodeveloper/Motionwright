import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { StorageUsage } from '@shared/storage'
import { categoryRows, formatSize } from '../lib/storage-view'

/** Space by type: one bar per category with its share of what the app uses. */
export function StorageUsageCard({ usage }: { usage: StorageUsage }) {
  const rows = categoryRows(usage)
  const total = rows.reduce((n, r) => n + r.bytes, 0)
  return (
    <Card>
      <Stack gap={3}>
        <Heading level={2}>Space used</Heading>
        <Text type="supporting">
          {formatSize(total)} used by Motionwright · {formatSize(usage.freeBytes)} free on this disk
        </Text>
        {rows.map((r) => (
          <Stack key={r.category} gap={1}>
            <Stack direction="horizontal" gap={2}>
              <Text weight="semibold">{r.label}</Text>
              <Text type="supporting">{formatSize(r.bytes)}</Text>
            </Stack>
            <ProgressBar label={r.label} isLabelHidden value={r.percent} />
          </Stack>
        ))}
        {usage.unreadable > 0 && (
          <Text type="supporting">
            {usage.unreadable} {usage.unreadable === 1 ? 'folder' : 'folders'} could not be read and{' '}
            {usage.unreadable === 1 ? 'is' : 'are'} not counted.
          </Text>
        )}
      </Stack>
    </Card>
  )
}
