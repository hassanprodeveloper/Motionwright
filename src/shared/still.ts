import { z } from 'zod'

/** What a version holds: a video, one image, a set of slide images, or a PDF (with a preview image per page). */
export const Media = z.enum(['video', 'image', 'slider', 'pdf'])
export type Media = z.infer<typeof Media>

/** Old records and blocks have no media: they are videos. */
export const mediaOf = (x: { media?: Media }): Media => x.media ?? 'video'

/** The kinds the still exporter handles (spec 009). */
export const StillKind = z.enum(['image', 'slider', 'pdf'])
export type StillKind = z.infer<typeof StillKind>

/** Capability event (ADR 0003): an export ends with exactly one `done` or `error`. */
export const StillEvent = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('progress'),
    /** One-based number of the file being made, and how many there are. */
    index: z.number().int().min(1),
    total: z.number().int().min(1),
  }),
  z.object({
    type: z.literal('done'),
    /** Ordered preview images: one PNG, the slides, or the PDF's pages. Relative to the out folder. */
    files: z.array(z.string()).min(1),
    /** The deliverable relative to the out folder: output.png, output.pdf, or the first slide. */
    output: z.string(),
  }),
  z.object({ type: z.literal('error'), error: z.string() }),
])
export type StillEvent = z.infer<typeof StillEvent>
