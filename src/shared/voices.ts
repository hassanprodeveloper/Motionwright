import { z } from 'zod'

/** The display name of an own voice: 1 to 60 characters. */
export const EntryName = z.string().trim().min(1).max(60)

/** A voice the user added to speak new scripts. In a voice setting or `audio_voiceover` it is `own-<id>`. */
export const VoiceUpload = z.object({
  id: z.uuid(),
  name: EntryName,
  seconds: z.number().positive(),
  createdAt: z.string(),
})
export type VoiceUpload = z.infer<typeof VoiceUpload>

/** The largest recording main accepts: 30 s of 16-bit mono at 96 kHz is about 5.8 MB. */
export const MAX_RECORDING_BYTES = 10 * 1024 * 1024

export const OWN_VOICE_PREFIX = 'own-'
/** The voice reference of an own voice, as used by `audio_voiceover` and the voice picker. */
export const ownVoiceRef = (id: string): string => `${OWN_VOICE_PREFIX}${id}`
/** The own voice id inside a voice reference, or undefined when it is not an own voice. */
export const ownVoiceId = (ref: string): string | undefined =>
  ref.startsWith(OWN_VOICE_PREFIX) ? ref.slice(OWN_VOICE_PREFIX.length) : undefined
