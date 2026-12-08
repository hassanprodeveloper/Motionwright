import { z } from 'zod'
import { RenderStage } from './render'

/** One saved result of a generation (ADR 0010). The highest number is the current version. */
export const Version = z.object({
  id: z.string().regex(/^v[1-9]\d*$/),
  number: z.number().int().min(1),
  stage: RenderStage,
  createdAt: z.string(),
  /** Paths relative to the generation folder. */
  draftFile: z.string(),
  outputFile: z.string().optional(),
  /** The user's request (one line) that produced this version. Absent for the first build. */
  request: z.string().optional(),
})
export type Version = z.infer<typeof Version>
