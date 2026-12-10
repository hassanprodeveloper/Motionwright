import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList'
import { Stack } from '@astryxdesign/core/Stack'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Text } from '@astryxdesign/core/Text'
import type { ModuleView } from '@shared/modules'
import { VOICE_SLOW_NOTICE } from '@shared/voice-notices'
import {
  moduleAction,
  moduleBadge,
  moduleDot,
  moduleMeta,
  progressPercent,
} from '../lib/modules-view'
import { GeneratingState } from './states/GeneratingState'

type Props = {
  module: ModuleView
  onInstall: (id: string) => void
  onRepair: (id: string) => void
  onCancel: (id: string) => void
}

/** One tool: StatusDot + state, then a MetadataList of real facts (incident-console style). */
export function ModuleRow({ module: m, onInstall, onRepair, onCancel }: Props) {
  const state = moduleBadge(m.state)
  const dot = moduleDot(m.state)
  const action = moduleAction(m.state)
  const run = { install: onInstall, repair: onRepair, cancel: onCancel }
  return (
    <Stack gap={2}>
      <Stack direction="horizontal" gap={2} vAlign="center">
        <StatusDot variant={dot.variant} isPulsing={dot.isPulsing} label={state.label} />
        <Text weight="semibold">{m.name}</Text>
        <Text type="supporting">{state.label}</Text>
        {!m.required && <Badge label="Optional" variant="neutral" />}
        {action && <Button label={action.label} size="sm" onClick={() => run[action.kind](m.id)} />}
      </Stack>
      <Text type="supporting">{m.purpose}</Text>
      {m.id === 'voice-engine' && <Text type="supporting">{VOICE_SLOW_NOTICE}</Text>}
      <MetadataList orientation="horizontal">
        {moduleMeta(m)
          .slice(1)
          .map((row) => (
            <MetadataListItem key={row.label} label={row.label}>
              <Text>{row.value}</Text>
            </MetadataListItem>
          ))}
      </MetadataList>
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
