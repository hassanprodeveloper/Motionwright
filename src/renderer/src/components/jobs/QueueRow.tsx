import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { JobRow } from '../../lib/jobs/rows'

type Props = {
  row: JobRow
  onCancel: (jobId: string) => void
  onRetry: (jobId: string) => void
  onOpenSession: (sessionId: string) => void
  onPauseSession?: (sessionId: string) => void
  onContinueSession?: (sessionId: string) => void
}

/** One job in the queue sheet: chat title, label, status, step or reason, progress, actions. */
export function QueueRow({
  row,
  onCancel,
  onRetry,
  onOpenSession,
  onPauseSession,
  onContinueSession,
}: Props) {
  return (
    <Stack gap={1} data-testid="queue-row" data-status={row.status}>
      <Stack direction="horizontal" gap={2} vAlign="center" justify="between">
        <Stack gap={0}>
          <Button
            label={row.sessionTitle}
            variant="ghost"
            size="sm"
            tooltip="Open this chat"
            onClick={() => onOpenSession(row.sessionId)}
          />
          <Text weight="semibold">{row.label}</Text>
        </Stack>
        <Badge label={row.statusWord} variant={row.tone} />
      </Stack>
      {row.detail && <Text type="supporting">{row.detail}</Text>}
      {row.percent !== undefined && (
        <ProgressBar label={`${row.label} progress`} isLabelHidden value={row.percent} />
      )}
      <Stack direction="horizontal" gap={2}>
        {row.canCancel && (
          <Button label="Cancel" variant="ghost" size="sm" onClick={() => onCancel(row.id)} />
        )}
        {row.canPause && onPauseSession && (
          <Button
            label="Pause chat"
            variant="ghost"
            size="sm"
            onClick={() => onPauseSession(row.sessionId)}
          />
        )}
        {row.canContinue && onContinueSession && (
          <Button
            label="Continue"
            variant="secondary"
            size="sm"
            onClick={() => onContinueSession(row.sessionId)}
          />
        )}
        {row.canRetry && (
          <Button label="Retry" variant="secondary" size="sm" onClick={() => onRetry(row.id)} />
        )}
      </Stack>
    </Stack>
  )
}
