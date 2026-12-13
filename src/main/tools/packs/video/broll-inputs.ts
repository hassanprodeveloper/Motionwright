import { z } from 'zod'
import { ElementRef } from '@shared/elements'
import { OutputHandle } from '@shared/tools/manifest'

/** Spec 061 S6: b-roll graphics over the user's own talking-head recording. */

export const BrollMode = z.enum(['cutaway', 'overlay'])
export type BrollMode = z.infer<typeof BrollMode>

export const BrollPosition = z.enum([
  'full',
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right',
  'center',
])
export type BrollPosition = z.infer<typeof BrollPosition>

const videoElement = ElementRef.refine((r) => r.kind === 'video', {
  message: 'Expected an uploaded video.',
})
/** The user's footage: an uploaded video (an @-mention or from the library) or a video output of this chat. */
export const FootageSource = z.union([videoElement, OutputHandle])
export type FootageSource = z.infer<typeof FootageSource>

export const BrollPlacement = z.strictObject({
  start: z.number().min(0).describe('Seconds into the footage where the graphic appears.'),
  end: z.number().positive().describe('Seconds where it leaves; held at least 1.5 s.'),
  mode: BrollMode.describe(
    'cutaway hides the speaker full frame; overlay is a graphic over the speaker.',
  ),
  position: BrollPosition.optional().describe(
    'Overlay only: where the graphic sits (default bottom-right, a card at 40% width). full keeps it full frame, for an overlay video with alpha.',
  ),
})
export type BrollPlacement = z.infer<typeof BrollPlacement>

const brollFields = {
  title: z.string().trim().min(1).max(80),
  source: FootageSource,
  overlay: OutputHandle.describe(
    'A rendered video output (video_render_final) with the graphics, as long as the footage; time t of it is shown at time t of the footage.',
  ),
  placements: z.array(BrollPlacement).min(1).max(60),
  outputId: z
    .uuid()
    .optional()
    .describe('Add a version to this video output instead of a new one.'),
}
export const VideoBrollInput = z.strictObject(brollFields)
export type VideoBrollInput = z.infer<typeof VideoBrollInput>

/** Job payload of `video.broll` (persisted; re-validated after a restart). */
export const VideoBrollPayload = z.strictObject({ ...brollFields, sessionId: z.uuid() })
export type VideoBrollPayload = z.infer<typeof VideoBrollPayload>

export const VideoTranscribeInput = z.strictObject({
  title: z.string().trim().min(1).max(80).default('Recording transcript'),
  source: FootageSource,
})
export type VideoTranscribeInput = z.infer<typeof VideoTranscribeInput>
export const VideoTranscribePayload = z.strictObject({
  ...VideoTranscribeInput.shape,
  sessionId: z.uuid(),
})
export type VideoTranscribePayload = z.infer<typeof VideoTranscribePayload>
