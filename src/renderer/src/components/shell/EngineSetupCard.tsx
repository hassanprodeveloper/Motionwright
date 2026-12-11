import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Stack } from '@astryxdesign/core/Stack'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Text } from '@astryxdesign/core/Text'
import type { EngineStatus } from '@shared/ipc/harness/contract-engine'
import { engineView, type EngineAction } from '../../lib/sessions/settings-view'

type Props = {
  status: EngineStatus | null
  isBusy: boolean
  onAction: (action: EngineAction) => void
  /** `engine:installCommand`, shown for copy-paste when install fails. */
  installCommand: string | null
}

const LABELS: Record<EngineAction, string> = {
  recheck: 'Re-check',
  install: 'Install',
  update: 'Update',
  login: 'Sign in',
}
const DOT = { success: 'success', warning: 'warning', error: 'error', neutral: 'neutral' } as const

/**
 * AC-49: the engine card on Setup and in Settings (ports the old ReadinessScreen + ClaudePanel onto
 * `engine:*`): StatusDot + `engineView` title/detail and one Button per action. Setup also keeps the
 * old modules list and voice-pack card (kept files, Phase 0).
 */
export function EngineSetupCard({ status, isBusy, onAction, installCommand }: Props): ReactNode {
  const view = engineView(status)
  return (
    <Card>
      <Stack gap={3}>
        <Stack direction="horizontal" gap={2} align="center">
          <StatusDot variant={DOT[view.tone]} label={view.title} isPulsing={status === null} />
          <Text weight="semibold">{view.title}</Text>
        </Stack>
        {view.detail && <Text type="supporting">{view.detail}</Text>}
        <Stack direction="horizontal" gap={2}>
          {view.actions.map((a) => (
            <Button
              key={a}
              label={LABELS[a]}
              variant={a === 'recheck' ? 'secondary' : 'primary'}
              isDisabled={isBusy}
              onClick={() => onAction(a)}
            />
          ))}
        </Stack>
        {!view.isReady && installCommand && view.actions.includes('install') && (
          <Stack gap={1}>
            <Text type="supporting">Or paste this into a terminal, then press Re-check:</Text>
            <Text type="code">{installCommand}</Text>
          </Stack>
        )}
      </Stack>
    </Card>
  )
}
