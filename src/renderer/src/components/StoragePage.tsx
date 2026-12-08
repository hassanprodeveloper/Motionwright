import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useStorage } from '../lib/use-storage'
import { LowDiskBanner } from './LowDiskBanner'
import { StorageUsageCard } from './StorageUsageCard'

/** Storage (ADR 0009): what uses the disk, and how to free it. */
export function StoragePage() {
  const storage = useStorage()
  const { usage } = storage
  return (
    <Stack gap={4}>
      <Stack direction="horizontal" gap={3}>
        <Heading level={1}>Storage</Heading>
        <Button label="Refresh" variant="ghost" onClick={() => void storage.reload()} />
      </Stack>
      {!usage && <Text type="supporting">Measuring…</Text>}
      {usage && (
        <>
          <LowDiskBanner freeBytes={usage.freeBytes} />
          <StorageUsageCard usage={usage} />
        </>
      )}
    </Stack>
  )
}
