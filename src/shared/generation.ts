import { z } from 'zod'
import { MusicSetting, VoiceSetting } from './library'
import { migrateSettingsVoice } from './removed-voice'

import { PRESETS } from './presets'
import { DestinationId, Kind } from './presets/schema'

export { DestinationId, Kind }

/** Destinations, derived from the presets (spec 013). */
export const DESTINATIONS: readonly { id: DestinationId; label: string; kind: Kind }[] =
  PRESETS.map(({ id, label, kind }) => ({ id, label, kind }))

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
    /** The collection this belongs to; absent means a one-off (spec 015). */
    collectionId: z.uuid().optional(),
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

const GenerationSettingsShape = z.object({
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
  /** An old preset voice id this file named (spec 038): the UI says "Voice no longer available" until a voice is chosen. */
  removedVoice: z.string().optional(),
})
/** Reading maps a removed preset voice to none plus `removedVoice`. */
export const GenerationSettings = z.preprocess(migrateSettingsVoice, GenerationSettingsShape)
export type GenerationSettings = z.infer<typeof GenerationSettings>
