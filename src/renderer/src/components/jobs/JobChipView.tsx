import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { JobSummary } from '@shared/jobs'
import { chipView } from '../../lib/jobs/chip'

type Props = {
  label: string
  job: JobSummary | undefined
  now?: number
  onCancel?: () => void
  onRetry?: () => void
}

/** Presentational card for a `job` chat block: label, status, step, elapsed time, progress, full error, Cancel/Retry. */
export function JobChipView({ label, job, now, onCancel, onRetry }: Props) {
  const v = chipView(label, job, now)
  return (
    <Stack gap={1} data-testid="job-chip">
      <Stack direction="horizontal" gap={2} vAlign="center">
        <Text weight="semibold">{v.label}</Text>
        <Badge label={v.statusWord} variant={v.tone} />
        {v.elapsed && <Text type="supporting">{v.elapsed}</Text>}
        {v.canCancel && onCancel && (
          <Button label="Cancel" variant="secondary" size="sm" onClick={onCancel} />
        )}
        {v.canRetry && onRetry && (
          <Button label="Retry" variant="secondary" size="sm" onClick={onRetry} />
        )}
      </Stack>
      {v.detail && <Text type="supporting">{v.detail}</Text>}
      {v.percent !== undefined && (
        <ProgressBar label={`${v.label} progress`} isLabelHidden value={v.percent} />
      )}
    </Stack>
  )
}
