import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import type { JobSummary } from '@shared/jobs'
import { failedBadgeText, queueButtonLabel, queueCounts } from '../../lib/jobs/counts'

type Props = {
  jobs: readonly JobSummary[]
  /** When the sheet was last opened; failures after it are highlighted. */
  seenAt?: string
  onOpen: () => void
}

/** Presentational bottom-bar button: running and waiting counts, plus a red badge for new failures (spec 049). */
export function QueueButtonView({ jobs, seenAt, onOpen }: Props) {
  const counts = queueCounts(jobs, seenAt)
  const failed = failedBadgeText(counts)
  return (
    <Stack direction="horizontal" gap={1} vAlign="center" data-testid="queue-button">
      <Button label={queueButtonLabel(counts)} variant="ghost" size="sm" onClick={onOpen} />
      {failed && <Badge label={failed} variant="error" data-testid="queue-failed" />}
    </Stack>
  )
}
