import { z } from 'zod'
import { Word } from './audio'
import { isRemovedPresetVoice, REMOVED_VOICE_MESSAGE } from './removed-voice'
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
  /** A narration recording played as it is (the default for old entries), or the user's own voice for speaking new scripts (spec 038). */
  kind: z.enum(['recording', 'voice']).optional(),
  /** When the user confirmed they have the right to use this voice (own voices only). */
  rightsConfirmedAt: z.string().optional(),
  /** Word times of a narration recording, cached after the first transcription. */
  transcript: z.array(Word).optional(),
})
export type LibraryEntry = z.infer<typeof LibraryEntry>

/** True for a voice the user added to speak new scripts; false for a narration recording. */
export const isOwnVoice = (e: Pick<LibraryEntry, 'kind'>): boolean => e.kind === 'voice'

export const LibraryView = z.object({
  entries: z.array(LibraryEntry),
})
export type LibraryView = z.infer<typeof LibraryView>

export const LibraryRef = z.object({ library: LibraryName, id: z.uuid() })

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'

/**
 * `rec:<id>`, `own:<id>`, `sample:<catalogue id>` or null. The old preset ids (`af_heart`) are no longer accepted on write;
 * files that still hold one are mapped on read (`removed-voice.ts`).
 */
export const VoiceSetting = z
  .string()
  .superRefine((v, ctx) => {
    if (isRemovedPresetVoice(v))
      return ctx.addIssue({ code: 'custom', message: REMOVED_VOICE_MESSAGE })
    if (v.startsWith('sample:')) {
      if (findVoiceSample(v.slice(7)) === undefined)
        ctx.addIssue({ code: 'custom', message: 'Unknown voice sample' })
    } else if (!new RegExp(`^(rec|own):${UUID}$`, 'i').test(v))
      ctx.addIssue({ code: 'custom', message: 'Use sample:<id>, own:<id> or rec:<id>' })
  })
  .nullable()
/** `generated`, `track:<id>` or null. */
export const MusicSetting = z
  .string()
  .regex(new RegExp(`^(generated|track:${UUID})$`, 'i'))
  .nullable()

export type VoiceChoice =
  | { kind: 'recording'; id: string }
  | { kind: 'sample'; id: string }
  /** A voice the user added: spoken in with the voice engine, from the stored clip. */
  | { kind: 'own'; id: string }
  /** An old preset id (`af_heart`) that reached code outside the loaders: no voice can speak it. */
  | { kind: 'removed'; id: string }
export type MusicChoice = { kind: 'generated' } | { kind: 'track'; id: string }

export function voiceIdOf(setting: string): VoiceChoice {
  if (setting.startsWith('rec:')) return { kind: 'recording', id: setting.slice(4) }
  if (setting.startsWith('sample:')) return { kind: 'sample', id: setting.slice(7) }
  if (setting.startsWith('own:')) return { kind: 'own', id: setting.slice(4) }
  return { kind: 'removed', id: setting }
}

export function musicIdOf(setting: string): MusicChoice {
  return setting.startsWith('track:')
    ? { kind: 'track', id: setting.slice(6) }
    : { kind: 'generated' }
}
