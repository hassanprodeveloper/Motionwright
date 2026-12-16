import { PackManifest } from '@shared/tools/manifest'
import type { PackDefinition } from '../../types'
import { jobsCancel } from './cancel'
import { JOBS_SKILL } from './skill'
import { jobsContinueSession, jobsPauseSession, jobsStopSession } from './session-control'
import { jobsStatus } from './status'
import { jobsUpdate } from './update'

export const jobsManifest = PackManifest.parse({
  id: 'jobs',
  title: 'Jobs',
  summary:
    'Background job queue: status, progress and cancel for renders, exports, voiceover and music.',
  tier: 'free',
  version: '1.0.0',
})

/** The jobs pack (spec 049). `jobs_status` is core; `jobs_cancel` and the pause, continue and stop tools (spec 054) are found and loaded on demand. */
export const pack: PackDefinition = {
  manifest: jobsManifest,
  skill: JOBS_SKILL,
  tools: [
    jobsStatus,
    jobsCancel,
    jobsPauseSession,
    jobsContinueSession,
    jobsStopSession,
    jobsUpdate,
  ],
}
