import { useJob } from '../../lib/jobs/use-queue'
import { JobChipView } from './JobChipView'

type Props = { jobId: string; label: string }

/** What W4's ChatBlockView renders for a `job` block; follows the job live (spec 049). */
export function JobChip({ jobId, label }: Props) {
  return <JobChipView label={label} job={useJob(jobId)} />
}
