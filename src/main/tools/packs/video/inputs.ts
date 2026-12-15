import { z } from 'zod'
import { VideoTargetId } from '@shared/design-targets'
import { VersionId } from '@shared/outputs'
import { OutputHandle } from '@shared/tools/manifest'
import { CompositionLib } from '@shared/motion-recipes'
import { FileWrite, PlacedElement, WorkName } from '../../../verify/workspace'
import { DEFAULT_VIDEO_FRAMES } from '../../../verify/contact-sheet'
import { SegmentNumber } from './segments'

export const VideoWriteInput = z.strictObject({
  name: WorkName.describe('Work folder of the composition, e.g. launch-video. Reuse it to edit.'),
  target: VideoTargetId,
  segment: SegmentNumber.optional().describe(
    'Write this composition as segment n of a long video (work/video/<name>/segments/<n>), each within the target length. Join with video_join.',
  ),
  files: z.array(FileWrite).min(1).max(30),
  elements: z
    .array(PlacedElement)
    .max(10)
    .default([])
    .describe('Images, logos or fonts from the library, copied to assets/<as>.'),
  audio: OutputHandle.optional().describe(
    'An audio output (voiceover) to use: its file and captions.json are copied to audio/.',
  ),
  libs: z
    .array(CompositionLib)
    .max(4)
    .default([])
    .describe(
      'Libraries to place as libs/<name>.js: three (window.THREE), lottie (window.lottie), d3 (window.d3), animejs (window.anime, v3). Load with <script src="libs/<name>.js"> before your own script.',
    ),
})
export type VideoWriteInput = z.infer<typeof VideoWriteInput>

export const AlphaFormat = z.enum(['webm', 'prores'])

export const VideoRenderInput = z.strictObject({
  name: WorkName,
  title: z.string().trim().min(1).max(80),
  segment: SegmentNumber.optional().describe(
    'Render this segment of a long video, one job per segment.',
  ),
  outputId: z
    .uuid()
    .optional()
    .describe('Add a version to this output instead of making a new one.'),
  alpha: z
    .boolean()
    .default(false)
    .describe(
      'Render with a real alpha channel (lower thirds, overlays): the page must have no background.',
    ),
  alphaFormat: AlphaFormat.default('webm').describe(
    'With alpha: webm (VP9, plays in the app and browsers) or prores (ProRes 4444 .mov for editors; no in-app preview).',
  ),
})
export type VideoRenderInput = z.infer<typeof VideoRenderInput>

export const VideoFinalInput = VideoRenderInput.extend({ outputId: z.uuid() })
export type VideoFinalInput = z.infer<typeof VideoFinalInput>

export const VideoVerifyInput = z.strictObject({
  outputId: z.uuid(),
  versionId: VersionId.optional().describe('Defaults to the current version.'),
  frames: z.number().int().min(4).max(12).default(DEFAULT_VIDEO_FRAMES),
})
export type VideoVerifyInput = z.infer<typeof VideoVerifyInput>

/** Job payload of `video.render` (persisted; re-validated after a restart). */
export const VideoRenderPayload = z.strictObject({
  sessionId: z.uuid(),
  name: WorkName,
  title: z.string().trim().min(1).max(80),
  stage: z.enum(['draft', 'final']),
  target: VideoTargetId,
  segment: SegmentNumber.optional(),
  outputId: z.uuid().optional(),
  /** Transparent render in this format; absent = the opaque MP4. */
  alpha: AlphaFormat.optional(),
})
export type VideoRenderPayload = z.infer<typeof VideoRenderPayload>

/**
 * `<work>/composition.json`, written by video_write: the target, and the audio output version used (its file
 * and captions.json sit in `<work>/audio/`; the runner copies captions.json into the video version).
 */
export const CompositionMeta = z.object({ target: VideoTargetId, audio: OutputHandle.optional() })
export type CompositionMeta = z.infer<typeof CompositionMeta>
