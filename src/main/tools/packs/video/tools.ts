import { defineTool } from '../../types'
import type { ToolDefinition } from '../../types'
import type { CreativeHost } from '../../../verify/host'
import { stub } from '../../../verify/stub'
import { VideoFinalInput, VideoRenderInput, VideoVerifyInput, VideoWriteInput } from './inputs'
import { videoRenderDraft, videoRenderFinal, videoVerify, videoWrite } from './manifest'

/**
 * video_write: writeWorkFiles(workDir(sessionDir,'video',name), files) and composition.json {target};
 * refused → error (nothing written) with a fix; ok → "Wrote N files: …" + the canvas and length limit.
 */
export const videoWriteTool: ToolDefinition = defineTool({
  manifest: videoWrite,
  input: VideoWriteInput,
  run: async (input, ctx) => stub('video_write', input, ctx),
})

/**
 * video_render_draft / video_render_final: work folder must hold index.html and composition.json, else error
 * naming video_write; final needs an existing output of kind video. ctx.enqueue `video.render`
 * { lane render, waitedOn true, label "Rendering draft|final of <title>" } → queued { jobId, position }.
 */
export const videoRenderDraftTool: ToolDefinition = defineTool({
  manifest: videoRenderDraft,
  input: VideoRenderInput,
  run: async (input, ctx) => stub('video_render_draft', input, ctx),
})

export const videoRenderFinalTool: ToolDefinition = defineTool({
  manifest: videoRenderFinal,
  input: VideoFinalInput,
  run: async (input, ctx) => stub('video_render_final', input, ctx),
})

/** video_verify: verifyVideo({ ctx, outputId, versionId, frames }, VIDEO_TARGETS[composition target], host). */
export const videoVerifyTool = (host: CreativeHost): ToolDefinition =>
  defineTool({
    manifest: videoVerify,
    input: VideoVerifyInput,
    run: async (input, ctx) => stub('video_verify', input, ctx, host),
  })
