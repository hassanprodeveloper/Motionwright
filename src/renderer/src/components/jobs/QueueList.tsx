import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Stack } from '@astryxdesign/core/Stack'
import type { JobSummary } from '@shared/jobs'
import { jobRows } from '../../lib/jobs/rows'
import { QueueRow } from './QueueRow'

export type QueueListProps = {
  jobs: readonly JobSummary[]
  /** Session id → title, from the sessions list. */
  titles: Readonly<Record<string, string>>
  onCancel: (jobId: string) => void
  onRetry: (jobId: string) => void
  onOpenSession: (sessionId: string) => void
  onPauseSession?: (sessionId: string) => void
  onContinueSession?: (sessionId: string) => void
}

/** Every job, running first, then waiting, then recent finished (spec 049). */
export function QueueList({
  jobs,
  titles,
  onCancel,
  onRetry,
  onOpenSession,
  onPauseSession,
  onContinueSession,
}: QueueListProps) {
  const rows = jobRows(jobs, titles)
  if (rows.length === 0)
    return (
      <EmptyState
        title="No jobs yet"
        description="Renders, exports and voiceovers show up here while they run."
        isCompact
      />
    )
  return (
    <Stack gap={4}>
      {rows.map((row) => (
        <QueueRow
          key={row.id}
          row={row}
          onCancel={onCancel}
          onRetry={onRetry}
          onOpenSession={onOpenSession}
          onPauseSession={onPauseSession}
          onContinueSession={onContinueSession}
        />
      ))}
    </Stack>
  )
}
