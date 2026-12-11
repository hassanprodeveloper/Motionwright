import { z } from 'zod'
import { VideoTargetId } from '@shared/design-targets'
import { OutputHandle } from '@shared/tools/manifest'
import { WorkName } from '../../../verify/workspace'

/** Spec 054: `video_join` joins segments 1..`segments` of one long video. */
const joinFields = {
  name: WorkName,
  title: z.string().trim().min(1).max(80),
  segments: z
    .number()
    .int()
    .min(2)
    .max(99)
    .describe('How many segments the video has; segments 1 to this number are joined in order.'),
  stage: z
    .enum(['draft', 'final'])
    .default('final')
    .describe('Which render of each segment to join. A draft join is a quick preview.'),
  audio: OutputHandle.optional().describe(
    'A voiceover (audio output) laid as one track over the whole joined video.',
  ),
  outputId: z
    .uuid()
    .optional()
    .describe('Add a version to this video output instead of a new one.'),
}

export const VideoJoinInput = z.strictObject(joinFields)
export type VideoJoinInput = z.infer<typeof VideoJoinInput>

/** Job payload of `video.join` (persisted; re-validated after a restart). */
export const VideoJoinPayload = z.strictObject({
  ...joinFields,
  sessionId: z.uuid(),
  target: VideoTargetId,
})
export type VideoJoinPayload = z.infer<typeof VideoJoinPayload>
