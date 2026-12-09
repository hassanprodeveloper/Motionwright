import { z } from 'zod'
import { Checks } from './checks'
import { GenerationSettings } from './generation'
import { RenderStage } from './render'
import { Media } from './still'

/** One saved result of a generation (ADR 0010). The highest number is the current version. */
export const Version = z.object({
  id: z.string().regex(/^v[1-9]\d*$/),
  number: z.number().int().min(1),
  stage: RenderStage,
  createdAt: z.string(),
  /** Paths relative to the generation folder. */
  draftFile: z.string(),
  outputFile: z.string().optional(),
  /** What the version holds. Absent on records made before stills existed: those are videos (see mediaOf). */
  media: Media.optional(),
  /** Every preview or deliverable file of a still (slides, PDF pages), in order. */
  outputFiles: z.array(z.string()).optional(),
  /** The user's request (one line) that produced this version. Absent for the first build. */
  request: z.string().optional(),
  /** The design guards' summary for this version. */
  checks: Checks.optional(),
})
export type Version = z.infer<typeof Version>

export const VersionId = z.string().regex(/^v[1-9]\d*$/)

/** What the version drawer shows besides the video: the settings it was made with and its files. */
export const AudioNames = z.object({ voice: z.string().optional(), music: z.string().optional() })
export type AudioNames = z.infer<typeof AudioNames>

export const VersionDetail = z.object({
  settings: GenerationSettings,
  /** Display names of the voice and music at the time; the entries may have been deleted since. */
  audioNames: AudioNames.optional(),
  /** Paths relative to the version folder. */
  files: z.array(z.string()),
})
export type VersionDetail = z.infer<typeof VersionDetail>
