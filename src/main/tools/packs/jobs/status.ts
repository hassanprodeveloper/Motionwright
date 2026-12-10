import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { notImplemented } from '../../../harness/not-implemented'
import { defineTool } from '../../types'

export const JobsStatusInput = z.object({
  /** One job of this chat; omit to list this chat's jobs. */
  jobId: z.uuid().optional(),
})
export type JobsStatusInput = z.infer<typeof JobsStatusInput>

export const jobsStatusManifest = ToolManifest.parse({
  name: 'jobs_status',
  pack: 'jobs',
  version: '1.0.0',
  label: 'Checking jobs',
  summary:
    'Job status: queued or running renders, exports, voiceovers in this chat with step, progress and place in line.',
  description:
    'Lists the jobs of this chat (video renders, image exports, voiceover, music) with status, current step, progress and how many jobs are ahead in line, then the most recent finished ones with their result or error. With `jobId`, shows one job and its output handles. A job you are waiting on resumes this chat by itself with a <background-result> message when it ends, so never call this in a loop to wait: call it once when the user asks how things are going, or before queuing more work. A chat can have at most 5 jobs waiting or running.',
  keywords: [
    'job',
    'status',
    'queue',
    'progress',
    'render',
    'export',
    'waiting',
    'running',
    'done',
    'failed',
  ],
  examples: [
    'how is my video render going?',
    'is the voiceover done yet?',
    'what is still in the queue?',
    'why did the export fail?',
  ],
  core: true,
  risk: 'local',
})

/** Read-only view of this chat's jobs via `ctx.jobs`; jobs of other chats are never shown. */
export const jobsStatus = defineTool({
  manifest: jobsStatusManifest,
  input: JobsStatusInput,
  run: async (input) => notImplemented(`jobs_status(${input.jobId ?? 'all'})`),
})
