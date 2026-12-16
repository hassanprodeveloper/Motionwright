import { useEffect, useState } from 'react'
import { useJob } from '../../lib/jobs/use-queue'
import { invokeHarness } from '../../lib/sessions/harness-ipc'
import { JobChipView } from './JobChipView'

type Props = { jobId: string; label: string }

const act = (channel: 'jobs:cancel' | 'jobs:retry', jobId: string): void => {
  void invokeHarness(channel, { jobId }).catch((e: unknown) => console.error('[jobs]', e))
}

/** What W4's ChatBlockView renders for a `job` block; follows the job live, with a ticking clock and Cancel/Retry (spec 049, 062). */
export function JobChip({ jobId, label }: Props) {
  const job = useJob(jobId)
  const [now, setNow] = useState(() => Date.now())
  const running = job?.status === 'running'
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [running])
  return (
    <JobChipView
      label={label}
      job={job}
      now={now}
      onCancel={() => act('jobs:cancel', jobId)}
      onRetry={() => act('jobs:retry', jobId)}
    />
  )
}
