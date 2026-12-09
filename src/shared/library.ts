import { z } from 'zod'
import { Word } from './audio'
import { findVoiceSample } from './voice-samples'

export const LibraryName = z.enum(['voices', 'music'])
export type LibraryName = z.infer<typeof LibraryName>

/** The display name of an entry: 1 to 60 characters (spec 008). */
export const EntryName = z.string().trim().min(1).max(60)

export const LibraryEntry = z.object({
  id: z.uuid(),
  name: EntryName,
  /** File name inside the entry's own folder, never a path. */
  file: z.string().min(1),
  seconds: z.number().positive(),
  createdAt: z.string(),
  source: z.enum(['upload', 'pack']),
  /** Word times of a narration recording, cached after the first transcription. */
  transcript: z.array(Word).optional(),
})
export type LibraryEntry = z.infer<typeof LibraryEntry>

/** Preset voice with the licence facts ADR 0007 requires. */
export const VoicePreset = z.object({
  id: z.string(),
  label: z.string(),
  language: z.string(),
  license: z.string(),
  commercialUse: z.boolean(),
})
export type VoicePreset = z.infer<typeof VoicePreset>

const kokoro = (id: string, label: string, language: string): VoicePreset => ({
  id,
  label,
  language,
  license: 'Apache-2.0 (Kokoro-82M)',
  commercialUse: true,
})

/** The preset voices of the Kokoro module. Only available once the voice module is ready. */
export const PRESET_VOICES: readonly VoicePreset[] = [
  kokoro('af_heart', 'Heart', 'English (US)'),
  kokoro('af_bella', 'Bella', 'English (US)'),
  kokoro('af_nicole', 'Nicole', 'English (US)'),
  kokoro('am_adam', 'Adam', 'English (US)'),
  kokoro('am_michael', 'Michael', 'English (US)'),
  kokoro('bf_emma', 'Emma', 'English (UK)'),
  kokoro('bm_george', 'George', 'English (UK)'),
]

export const LibraryView = z.object({
  entries: z.array(LibraryEntry),
  /** Voices library only. */
  presets: z.array(VoicePreset),
})
export type LibraryView = z.infer<typeof LibraryView>

export const LibraryRef = z.object({ library: LibraryName, id: z.uuid() })

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'

/** `<presetId>`, `rec:<id>`, `sample:<catalogue id>` or null. */
export const VoiceSetting = z
  .string()
  .regex(new RegExp(`^([a-z]{2}_[a-z]+|rec:${UUID}|sample:[a-z0-9-]+)$`, 'i'))
  .refine((v) => !v.startsWith('sample:') || findVoiceSample(v.slice(7)) !== undefined, {
    message: 'Unknown voice sample',
  })
  .nullable()
/** `generated`, `track:<id>` or null. */
export const MusicSetting = z
  .string()
  .regex(new RegExp(`^(generated|track:${UUID})$`, 'i'))
  .nullable()

export type VoiceChoice =
  | { kind: 'preset'; id: string }
  | { kind: 'recording'; id: string }
  | { kind: 'sample'; id: string }
export type MusicChoice = { kind: 'generated' } | { kind: 'track'; id: string }

export function voiceIdOf(setting: string): VoiceChoice {
  if (setting.startsWith('rec:')) return { kind: 'recording', id: setting.slice(4) }
  if (setting.startsWith('sample:')) return { kind: 'sample', id: setting.slice(7) }
  return { kind: 'preset', id: setting }
}

export function musicIdOf(setting: string): MusicChoice {
  return setting.startsWith('track:')
    ? { kind: 'track', id: setting.slice(6) }
    : { kind: 'generated' }
}
