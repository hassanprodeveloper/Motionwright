import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { StorageUsage } from '@shared/storage'
import { StorageTree } from './StorageTree'

type Props = {
  generations: StorageUsage['generations']
  onClear: (ids: string[] | 'all') => void
  /** Bulk actions on the selected videos (each opens its own confirmation or runs at once). */
  onTrash: (ids: string[]) => void
  onExport: (ids: string[]) => void
  onRevoice: (ids: string[]) => void
  /** Ids of videos that can be re-voiced; the button is off when none of the selected is. */
  revoiceable: ReadonlySet<string>
  isRevoicing: boolean
}

/** Space per video and per version, with bulk actions on the selected videos. */
export function StorageGenerations({
  generations,
  onClear,
  onTrash,
  onExport,
  onRevoice,
  revoiceable,
  isRevoicing,
}: Props) {
  const withHistory = generations.filter((g) => (g.history ?? 0) > 0)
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
          Open a video to see its versions. Select videos to clear history, re-voice, export or move
          them to the trash.
        </Text>
        <StorageTree
          generations={generations}
          actions={(ids, clear) => (
            <Stack direction="horizontal" gap={2} wrap="wrap">
              <Button label="Clear history" size="sm" onClick={() => onClear(ids)} />
              <Button
                label="Re-voice"
                size="sm"
                isDisabled={isRevoicing || !ids.some((id) => revoiceable.has(id))}
                onClick={() => onRevoice(ids.filter((id) => revoiceable.has(id)))}
              />
              <Button
                label="Export"
                size="sm"
                onClick={() => {
                  onExport(ids)
                }}
              />
              <Button
                label="Move to trash"
                size="sm"
                variant="destructive"
                onClick={() => {
                  onTrash(ids)
                  clear()
                }}
              />
            </Stack>
          )}
        />
      </Stack>
    </Card>
  )
}
