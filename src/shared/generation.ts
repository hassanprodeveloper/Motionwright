import { z } from 'zod'
import { MusicSetting, VoiceSetting } from './library'

export const Kind = z.enum(['video', 'image', 'slider', 'pdf'])
export type Kind = z.infer<typeof Kind>

/** Minimal destination list for slice 3. Full presets (sizes, limits, safe areas) arrive in slice 13. */
export const DESTINATIONS = [
  { id: 'youtube-video', label: 'YouTube video', kind: 'video' },
  { id: 'youtube-short', label: 'YouTube Short', kind: 'video' },
  { id: 'instagram-reel', label: 'Instagram Reel', kind: 'video' },
  { id: 'ad', label: 'Ad', kind: 'video' },
  { id: 'poster', label: 'Poster', kind: 'image' },
  { id: 'instagram-post', label: 'Instagram post', kind: 'image' },
  { id: 'linkedin-post', label: 'LinkedIn post', kind: 'image' },
  { id: 'instagram-carousel', label: 'Instagram carousel', kind: 'slider' },
  { id: 'linkedin-document', label: 'LinkedIn document (PDF)', kind: 'pdf' },
] as const satisfies readonly { id: string; label: string; kind: Kind }[]

export const DestinationId = z.enum([
  'youtube-video',
  'youtube-short',
  'instagram-reel',
  'ad',
  'poster',
  'instagram-post',
  'linkedin-post',
  'instagram-carousel',
  'linkedin-document',
])
export type DestinationId = z.infer<typeof DestinationId>

export const kindOf = (id: DestinationId): Kind =>
  DESTINATIONS.find((d) => d.id === id)?.kind ?? 'video'

/** One chat that makes one output. Kind and destination are locked for its whole life (ADR 0010). */
export const Generation = z
  .object({
    id: z.uuid(),
    title: z.string().min(1),
    kind: Kind,
    destination: DestinationId,
    createdAt: z.string(),
    sessionId: z.string().optional(),
  })
  .refine((g) => kindOf(g.destination) === g.kind, { message: 'Kind does not match destination' })
export type Generation = z.infer<typeof Generation>

/** The agent may change these. Kind and destination are locked fields. */
export const EditableSettings = z.strictObject({
  description: z.string(),
  style: z.string().nullable(),
  voice: VoiceSetting,
  music: MusicSetting,
  captions: z.boolean(),
  brandKitId: z.string().nullable(),
})

export const GenerationSettings = z.object({
  kind: Kind,
  destination: DestinationId,
  description: z.string().default(''),
  style: z.string().nullable().default(null),
  voice: VoiceSetting.default(null),
  music: MusicSetting.default(null),
  captions: z.boolean().default(false),
  brandKitId: z.string().nullable().default(null),
  /** Web research for this generation (spec 011). Only the user changes it; the agent cannot. */
  research: z.boolean().default(true),
})
export type GenerationSettings = z.infer<typeof GenerationSettings>
