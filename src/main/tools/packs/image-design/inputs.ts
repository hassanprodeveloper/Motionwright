import { z } from 'zod'
import { CustomSize, DesignTargetId, Size, StillFormat } from '@shared/design-targets'
import { VersionId } from '@shared/outputs'
import { FileWrite, PlacedElement, WorkName } from '../../../verify/workspace'

export const ImageWriteInput = z.strictObject({
  name: WorkName.describe('Work folder, e.g. launch-thumbnail. Reuse it to edit.'),
  target: DesignTargetId,
  /** Custom canvas; the target still gives layout rules, safe insets (as fractions) and formats. */
  size: CustomSize.optional().describe(
    'Only when the user asks for a size other than the target canvas.',
  ),
  files: z.array(FileWrite).min(1).max(30),
  elements: z.array(PlacedElement).max(10).default([]),
})
export type ImageWriteInput = z.infer<typeof ImageWriteInput>

export const ImageExportInput = z.strictObject({
  name: WorkName,
  title: z.string().trim().min(1).max(80),
  format: StillFormat.optional().describe("Defaults to the target's first format."),
  outputId: z
    .uuid()
    .optional()
    .describe('Add a version to this output instead of making a new one.'),
})
export type ImageExportInput = z.infer<typeof ImageExportInput>

export const ImageVerifyInput = z.strictObject({
  outputId: z.uuid(),
  versionId: VersionId.optional(),
})
export type ImageVerifyInput = z.infer<typeof ImageVerifyInput>

/** Job payload of `image.export`. */
export const ImageExportPayload = z.strictObject({
  sessionId: z.uuid(),
  name: WorkName,
  title: z.string().trim().min(1).max(80),
  target: DesignTargetId,
  /** Resolved canvas: the custom size or the target's. */
  canvas: Size,
  format: StillFormat,
  outputId: z.uuid().optional(),
})
export type ImageExportPayload = z.infer<typeof ImageExportPayload>

/** `<work>/design.json`, written by image_write. */
export const DesignMeta = z.object({ target: DesignTargetId, size: CustomSize.optional() })
export type DesignMeta = z.infer<typeof DesignMeta>
