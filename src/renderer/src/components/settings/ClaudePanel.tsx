import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'
import type { ClaudeStatus, ClaudeUsage } from '@shared/claude'
import { readinessView } from '../../lib/readiness-view'
import { claudeFacts } from '../../lib/settings-view'
import { statusBarView } from '../../lib/usage-view'
import { useNow } from '../../lib/use-now'
import { SettingsCard } from './SettingsCard'
import { SettingsRow } from './SettingsRow'

type Props = {
  status: ClaudeStatus | null
  usage: ClaudeUsage | null
  isBusy: boolean
  onRefresh: () => void
  /** Opens the full Claude setup screen (install, sign in, update). */
  onOpenSetup: () => void
}

/** Connection state, plan and limits (spec 019 status bar data), with Re-check and setup help. */
export function ClaudePanel({ status, usage, isBusy, onRefresh, onOpenSetup }: Props) {
  const view = statusBarView(status, usage, useNow())
  const readiness = status ? readinessView(status.state) : null
  return (
    <>
      <SettingsCard title="Connection">
        <SettingsRow
          title={readiness?.title ?? 'Checking Claude…'}
          description={readiness?.explanation}
          control={
            <>
              <Badge label={view.label} variant={view.badge} />{' '}
              <Button label="Re-check" size="sm" isLoading={isBusy} onClick={onRefresh} />
            </>
          }
        />
        {readiness && !readiness.canContinue && (
          <SettingsRow
            title="Fix this"
            description="Install, update or sign in on the Claude setup screen."
            control={<Button label="Open Claude setup" variant="primary" onClick={onOpenSetup} />}
          />
        )}
        {claudeFacts(status).map((f) => (
          <SettingsRow key={f.label} title={f.label} control={<Text type="code">{f.value}</Text>} />
        ))}
      </SettingsCard>
      {status?.state === 'ready' && (
        <SettingsCard title="Limits">
          {view.limits.map((l) => (
            <SettingsRow
              key={l.label}
              title={`${l.label} limit`}
              description={`Resets in ${l.resets}`}
              control={
                <Badge
                  label={`${l.percent}% used`}
                  variant={l.level === 'high' ? 'warning' : 'neutral'}
                />
              }
            />
          ))}
          {view.limitsNote && <SettingsRow title="Limits" description={view.limitsNote} />}
        </SettingsCard>
      )}
    </>
  )
}
