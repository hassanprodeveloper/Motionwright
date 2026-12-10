import { existsSync } from 'node:fs'
import type { ToolOutcome } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import type { ToolDefinition } from '../../types'
import { workDir } from '../../../verify/workspace'
import { VideoJoinInput } from './join-inputs'
import { videoJoin } from './join-manifest'
import { VIDEO_JOIN_KIND } from './join-runner'
import { missingSegments } from './segments'
import { composition } from './tools'

const fail = (error: string, fix: string): ToolOutcome => ({ status: 'error', error, fix })

/** video_join: checks every segment has its render, then queues `video.join`. */
export const videoJoinTool: ToolDefinition = defineTool({
  manifest: videoJoin,
  input: VideoJoinInput,
  run: async (input, ctx) => {
    const meta = await composition(ctx, input.name, 1)
    if (!meta)
      return fail(
        `work/video/${input.name}/segments/1 has no composition.`,
        'Write the segments with video_write (segment 1, 2, ...) and render each, then join.',
      )
    const root = workDir(ctx.sessionDir, 'video', input.name)
    const missing = missingSegments(root, input.segments, input.stage, existsSync)
    if (missing.length)
      return fail(
        missing.join(' '),
        `Render the missing segments (video_render_${input.stage === 'final' ? 'final' : 'draft'} with segment), then join again.`,
      )
    if (input.outputId) {
      const out = await ctx.outputs.get(ctx.session.id, input.outputId)
      if (!out || out.kind !== 'video')
        return fail(
          `${input.outputId} is not a video output of this session.`,
          'Pass the outputId of the video, or leave it out.',
        )
    }
    const label = `Joining ${String(input.segments)} segments of ${input.title}`
    const { jobId, position } = await ctx.enqueue({
      sessionId: ctx.session.id,
      lane: 'render',
      kind: VIDEO_JOIN_KIND,
      payload: { ...input, sessionId: ctx.session.id, target: meta.target },
      label,
      waitedOn: true,
    })
    return {
      status: 'queued',
      summary: `${label} is queued (position ${String(position)}). You will get the result when it is done.`,
      jobId,
      position,
    }
  },
})
