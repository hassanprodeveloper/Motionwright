import { Badge } from '@astryxdesign/core/Badge'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { JobSummary } from '@shared/jobs'
import { chipView } from '../../lib/jobs/chip'

type Props = { label: string; job: JobSummary | undefined }

/** Presentational chip for a `job` chat block: label, status badge, step or error, progress. */
export function JobChipView({ label, job }: Props) {
  const v = chipView(label, job)
  return (
    <Stack gap={1} data-testid="job-chip">
      <Stack direction="horizontal" gap={2} vAlign="center">
        <Text weight="semibold">{v.label}</Text>
        <Badge label={v.statusWord} variant={v.tone} />
      </Stack>
      {v.detail && <Text type="supporting">{v.detail}</Text>}
      {v.percent !== undefined && (
        <ProgressBar label={`${v.label} progress`} isLabelHidden value={v.percent} />
      )}
    </Stack>
  )
}
