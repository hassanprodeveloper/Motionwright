import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ModuleView } from '@shared/modules'
import { formatBytes, moduleAction, moduleBadge, progressPercent } from '../lib/modules-view'
import { GeneratingState } from './states/GeneratingState'

type Props = {
  module: ModuleView
  onInstall: (id: string) => void
  onRepair: (id: string) => void
  onCancel: (id: string) => void
}

export function ModuleRow({ module: m, onInstall, onRepair, onCancel }: Props) {
  const badge = moduleBadge(m.state)
  const action = moduleAction(m.state)
  const run = { install: onInstall, repair: onRepair, cancel: onCancel }
  const size = m.sizeBytes > 0 ? ` · ${formatBytes(m.sizeBytes)}` : ' · included with the app'
  return (
    <Stack gap={1}>
      <Stack direction="horizontal" gap={2}>
        <Text weight="semibold">{m.name}</Text>
        <Badge label={badge.label} variant={badge.variant} />
        {!m.required && <Badge label="Optional" variant="neutral" />}
        {action && <Button label={action.label} size="sm" onClick={() => run[action.kind](m.id)} />}
      </Stack>
      <Text type="supporting">
        {m.purpose}
        {size} · v{m.version} · {m.license}
      </Text>
      {(m.state === 'downloading' || m.state === 'installing') && (
        <GeneratingState
          label={m.state === 'installing' ? `Installing ${m.name}…` : `Downloading ${m.name}…`}
          percent={m.state === 'installing' ? undefined : progressPercent(m.progress)}
        />
      )}
      {m.error && <Text type="supporting">{m.error}</Text>}
    </Stack>
  )
}
