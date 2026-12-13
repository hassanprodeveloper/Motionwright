import { defineTool } from '../../types'
import type { ToolDefinition } from '../../types'
import { VideoBrollInput, VideoTranscribeInput } from './broll-inputs'
import { videoBroll, videoTranscribe } from './broll-manifest'
import { VIDEO_BROLL_KIND } from './broll-runner'
import { footagePath } from './broll-source'
import { VIDEO_TRANSCRIBE_KIND } from './broll-transcribe'

const queued = (label: string, jobId: string, position: number) => ({
  status: 'queued' as const,
  summary: `${label} is queued (position ${String(position)}). You will get the result when it is done.`,
  jobId,
  position,
})

/** video_transcribe: checks the recording exists, then queues `video.transcribe`. */
export const videoTranscribeTool: ToolDefinition = defineTool({
  manifest: videoTranscribe,
  input: VideoTranscribeInput,
  run: async (input, ctx) => {
    try {
      await footagePath(ctx, ctx.session.id, input.source, ['video', 'audio'])
    } catch (e) {
      return {
        status: 'error',
        error: e instanceof Error ? e.message : 'The recording was not found.',
        fix: 'Pass the uploaded video the user attached, or a video output handle.',
      }
    }
    const label = `Transcribing ${input.title}`
    const { jobId, position } = await ctx.enqueue({
      sessionId: ctx.session.id,
      lane: 'render',
      kind: VIDEO_TRANSCRIBE_KIND,
      payload: { ...input, sessionId: ctx.session.id },
      label,
      waitedOn: true,
    })
    return queued(label, jobId, position)
  },
})

/** video_broll: checks the footage and the graphics video exist, then queues `video.broll`. */
export const videoBrollTool: ToolDefinition = defineTool({
  manifest: videoBroll,
  input: VideoBrollInput,
  run: async (input, ctx) => {
    try {
      await footagePath(ctx, ctx.session.id, input.source)
      await footagePath(ctx, ctx.session.id, input.overlay)
    } catch (e) {
      return {
        status: 'error',
        error: e instanceof Error ? e.message : 'The footage was not found.',
        fix: 'source is the uploaded video; overlay is the video output of the rendered graphics (video_render_final).',
      }
    }
    const label = `Adding b-roll to ${input.title}`
    const { jobId, position } = await ctx.enqueue({
      sessionId: ctx.session.id,
      lane: 'render',
      kind: VIDEO_BROLL_KIND,
      payload: { ...input, sessionId: ctx.session.id },
      label,
      waitedOn: true,
    })
    return queued(label, jobId, position)
  },
})
