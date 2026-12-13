import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { VIDEO_TARGETS, VideoTargetId } from '@shared/design-targets'
import type { ToolOutcome } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import type { ToolContext, ToolDefinition } from '../../types'
import type { CreativeHost } from '../../../verify/host'
import { verifyVideo } from '../../../verify/run'
import { workDir } from '../../../verify/workspace'
import {
  CompositionMeta,
  VideoFinalInput,
  VideoRenderInput,
  VideoVerifyInput,
  VideoWriteInput,
} from './inputs'
import type { VideoRenderInput as RenderInput } from './inputs'
import {
  videoRenderDraft,
  videoRenderFinal,
  videoVerify,
  videoWrite as writeManifest,
} from './manifest'
import { VIDEO_RENDER_KIND } from './runner'
import { segmentLabel, segmentRoot } from './segments'
import { videoWrite } from './write'

export const videoWriteTool: ToolDefinition = defineTool({
  manifest: writeManifest,
  input: VideoWriteInput,
  run: videoWrite,
})

/** composition.json of a work folder that also holds index.html, or undefined. */
export async function composition(
  ctx: ToolContext,
  name: string,
  segment?: number,
): Promise<CompositionMeta | undefined> {
  const root = segmentRoot(workDir(ctx.sessionDir, 'video', name), segment)
  try {
    await readFile(join(root, 'index.html'))
    return CompositionMeta.parse(JSON.parse(await readFile(join(root, 'composition.json'), 'utf8')))
  } catch {
    return undefined
  }
}

/** Checks the folder (and the output, when given), then queues `video.render` for the stage. */
async function queueRender(
  input: RenderInput,
  stage: 'draft' | 'final',
  ctx: ToolContext,
): Promise<ToolOutcome> {
  const meta = await composition(ctx, input.name, input.segment)
  if (!meta) {
    return {
      status: 'error',
      error: `work/video/${input.name}${segmentLabel(input.segment)} has no composition (index.html and composition.json).`,
      fix: 'Call video_write with the composition files first, then render.',
    }
  }
  if (input.outputId) {
    const out = await ctx.outputs.get(ctx.session.id, input.outputId)
    if (!out || out.kind !== 'video') {
      return {
        status: 'error',
        error: `${input.outputId} is not a video output of this session.`,
        fix: 'Pass the outputId of the draft video, or leave it out.',
      }
    }
  }
  const payload = {
    sessionId: ctx.session.id,
    name: input.name,
    title: input.title,
    stage,
    target: meta.target,
    ...(input.segment === undefined ? {} : { segment: input.segment }),
    ...(input.outputId ? { outputId: input.outputId } : {}),
    ...(input.alpha ? { alpha: input.alphaFormat } : {}),
  }
  const label = `Rendering ${stage}${input.alpha ? ' (transparent)' : ''} of ${input.title}${segmentLabel(input.segment)}`
  const { jobId, position } = await ctx.enqueue({
    sessionId: ctx.session.id,
    lane: 'render',
    kind: VIDEO_RENDER_KIND,
    payload,
    label,
    waitedOn: true,
  })
  return {
    status: 'queued',
    summary: `${label} is queued (position ${position}). You will get the result when it is done.`,
    jobId,
    position,
  }
}

export const videoRenderDraftTool: ToolDefinition = defineTool({
  manifest: videoRenderDraft,
  input: VideoRenderInput,
  run: (input, ctx) => queueRender(input, 'draft', ctx),
})

export const videoRenderFinalTool: ToolDefinition = defineTool({
  manifest: videoRenderFinal,
  input: VideoFinalInput,
  run: (input, ctx) => queueRender(input, 'final', ctx),
})

/** video_verify: verifyVideo against the output's destination target (youtube-video when unknown). */
export const videoVerifyTool = (host: CreativeHost): ToolDefinition =>
  defineTool({
    manifest: videoVerify,
    input: VideoVerifyInput,
    run: async (input, ctx) => {
      const out = await ctx.outputs.get(ctx.session.id, input.outputId)
      const id = VideoTargetId.safeParse(out?.destination)
      const target = VIDEO_TARGETS[id.success ? id.data : 'youtube-video']
      return verifyVideo(
        { ctx, outputId: input.outputId, versionId: input.versionId, frames: input.frames },
        target,
        host,
      )
    },
  })
