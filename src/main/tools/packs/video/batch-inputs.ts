import { z } from 'zod'
import { VideoTargetId } from '@shared/design-targets'
import { WorkName } from '../../../verify/workspace'
import { RowKey, Row } from './batch-rows'

const batchFields = {
  name: WorkName.describe('Work folder of the template composition (written with video_write).'),
  title: z.string().trim().min(1).max(80),
  rows: z
    .array(z.record(z.string(), z.unknown()))
    .optional()
    .describe('One object per video, e.g. [{ "headline": "Spring sale" }]. Up to 50 rows.'),
  csv: z
    .string()
    .max(200_000)
    .optional()
    .describe('Alternative to rows: CSV text, first line = column names.'),
  labelColumn: RowKey.optional().describe('Column whose value names each version.'),
  stage: z.enum(['draft', 'final']).default('draft'),
  outputId: z
    .uuid()
    .optional()
    .describe('Add the versions to this video output instead of a new one.'),
}

export const VideoBatchInput = z.strictObject(batchFields)
export type VideoBatchInput = z.infer<typeof VideoBatchInput>

/** Job payload of `video.batch` (persisted; re-validated after a restart). */
export const VideoBatchPayload = z.strictObject({
  name: batchFields.name,
  title: batchFields.title,
  rows: z.array(Row).min(1),
  labelColumn: batchFields.labelColumn,
  stage: batchFields.stage,
  outputId: batchFields.outputId,
  sessionId: z.uuid(),
  target: VideoTargetId,
})
export type VideoBatchPayload = z.infer<typeof VideoBatchPayload>
