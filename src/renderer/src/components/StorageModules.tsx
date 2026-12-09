import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ModuleView } from '@shared/modules'
import { moduleBadge } from '../lib/modules-view'
import { formatSize, moduleStorageLabel } from '../lib/storage-view'

type Props = {
  modules: ModuleView[]
  /** Installed size by module id. */
  sizes: Record<string, number>
  onRemove: (m: ModuleView) => void
  onInstall: (id: string) => void
}

/** Downloaded tools and models: remove to free space, install again any time. */
export function StorageModules({ modules, sizes, onRemove, onInstall }: Props) {
  return (
    <Card>
      <Stack gap={3}>
        <Heading level={2}>Downloaded tools</Heading>
        {modules.map((m) => {
          const builtIn = m.sizeBytes === 0
          const installed = m.state === 'ready' || m.state === 'broken'
          const badge = moduleBadge(m.state)
          return (
            <Stack key={m.id} gap={1}>
              <Stack direction="horizontal" gap={2}>
                <Text weight="semibold">{m.name}</Text>
                <Badge label={builtIn ? 'Built in' : badge.label} variant={badge.variant} />
                {!builtIn && installed && (
                  <Button label="Remove" size="sm" onClick={() => onRemove(m)} />
                )}
                {!builtIn && m.state === 'missing' && (
                  <Button label="Install" size="sm" onClick={() => onInstall(m.id)} />
                )}
              </Stack>
              <Text type="supporting">
                {builtIn
                  ? 'Included with the app'
                  : installed
                    ? moduleStorageLabel(m.state, sizes[m.id] ?? 0)
                    : `Not installed · download ${formatSize(m.sizeBytes)}`}
              </Text>
            </Stack>
          )
        })}
      </Stack>
    </Card>
  )
}
