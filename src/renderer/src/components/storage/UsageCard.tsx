import type { ReactElement } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Card } from '@astryxdesign/core/Card'
import { HStack } from '@astryxdesign/core/HStack'
import { Heading } from '@astryxdesign/core/Heading'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { StorageUsage } from '@shared/assets/storage'
import { categoryBars, diskLevel, formatBytes } from '../../lib/storage/storage-view'

const DISK_BANNER = {
  warn: { status: 'warning', title: 'Your disk is low on space' },
  error: { status: 'error', title: 'Your disk is almost full' },
} as const

/** Disk use by category (a bar per category with its share), free space, and a `Banner` when space runs low. */
export function UsageCard({ usage }: { usage: StorageUsage }): ReactElement {
  const level = diskLevel(usage.freeBytes)
  const bars = categoryBars(usage)
  const used = bars.reduce((n, b) => n + b.bytes, 0)
  return (
    <VStack gap={3}>
      {level !== 'ok' ? (
        <Banner
          status={DISK_BANNER[level].status}
          title={DISK_BANNER[level].title}
          description={`${formatBytes(usage.freeBytes)} free. Empty the trash or export and remove old chats.`}
          collapsible={false}
        />
      ) : null}
      <Card>
        <VStack gap={3}>
          <HStack gap={2} hAlign="between" vAlign="center">
            <Heading level={2}>{formatBytes(used)} used</Heading>
            <Text color="secondary">{formatBytes(usage.freeBytes)} free on this disk</Text>
          </HStack>
          {bars.map((b) => (
            <ProgressBar
              key={b.category}
              label={`${b.label} · ${formatBytes(b.bytes)}`}
              value={Math.round(b.share * 100)}
              hasValueLabel
            />
          ))}
          {usage.unreadable > 0 ? (
            <Text type="supporting" color="secondary">
              {formatBytes(usage.unreadable)} could not be read and is not counted.
            </Text>
          ) : null}
        </VStack>
      </Card>
    </VStack>
  )
}
