import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { defineTool } from '../../types'

export const JobsCancelInput = z.object({ jobId: z.uuid() })
export type JobsCancelInput = z.infer<typeof JobsCancelInput>

export const jobsCancelManifest = ToolManifest.parse({
  name: 'jobs_cancel',
  pack: 'jobs',
  version: '1.0.0',
  label: 'Cancelling a job',
  summary:
    'Cancel a queued or running job in this chat (render, export, voiceover, music) by its job id.',
  description:
    'Stops one job of this chat: a queued job never starts; a running job has its process stopped. The job is marked cancelled and does not resume the chat. Cancelling a job that already ended changes nothing and says so. Use it when the user asks to stop something, or before re-queuing work whose input you changed. Jobs of other chats cannot be cancelled here.',
  keywords: ['cancel', 'stop', 'abort', 'job', 'render', 'export', 'queue', 'kill'],
  examples: ['stop the render', 'cancel that voiceover', 'never mind the export, cancel it'],
  core: false,
  risk: 'local',
})

/** Idempotent cancel of one job of this chat via `ctx.jobs.cancel`. */
export const jobsCancel = defineTool({
  manifest: jobsCancelManifest,
  input: JobsCancelInput,
  run: async (input, ctx) => {
    const job = await ctx.jobs.get(input.jobId)
    if (!job || job.sessionId !== ctx.session.id)
      return {
        status: 'error',
        error: 'No job with this id in this chat.',
        fix: 'Call jobs_status to see the ids of this chat’s jobs.',
      }
    if (job.status !== 'queued' && job.status !== 'running')
      return {
        status: 'ok',
        summary: `${job.label} already ended (${job.status}); nothing to cancel.`,
        handles: [],
      }
    const after = await ctx.jobs.cancel(job.id)
    return { status: 'ok', summary: `Cancelled ${after.label}.`, handles: [] }
  },
})
