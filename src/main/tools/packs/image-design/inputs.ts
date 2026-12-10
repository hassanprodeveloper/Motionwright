import { z } from 'zod'
import { CustomSize, DesignTargetId, Size, StillFormat } from '@shared/design-targets'
import { ElementRef } from '@shared/elements'
import { VersionId } from '@shared/outputs'
import { FileWrite, WorkName } from '../../../verify/workspace'

/** A library element (user image or logo, usually an @-mention) to copy into the work folder. */
export const PlacedElement = z.strictObject({
  ref: ElementRef.refine(
    (r) => r.kind === 'image' || r.kind === 'logo',
    'Only image and logo elements can be placed.',
  ),
  as: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]*\.(png|jpe?g|webp|gif|svg)$/, 'A file name like photo.png')
    .optional()
    .describe('File name under assets/; defaults to the element name.'),
})
export type PlacedElement = z.infer<typeof PlacedElement>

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
