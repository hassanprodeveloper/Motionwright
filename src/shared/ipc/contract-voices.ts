import { z } from 'zod'
import { EntryName } from '../library'
import { Settings } from '../settings'
import { VoiceSample } from '../voice-samples'

/** A voice the user added to speak new scripts (`own:<id>` in a voice setting). */
export const VoiceUpload = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  seconds: z.number().positive(),
  createdAt: z.string(),
})
export type VoiceUpload = z.infer<typeof VoiceUpload>

/** The largest recording main accepts: 30 s of 16-bit mono at 96 kHz is about 5.8 MB. */
export const MAX_RECORDING_BYTES = 10 * 1024 * 1024

/** Voice sample channels (spec 038), spread into the main contract. */
export const voicesContract = {
  /** Installs the voice pack from a zip file the user picked. Rejects anything that is not a valid pack. */
  'voices:importPack': {
    input: z.object({ path: z.string().min(1) }),
    output: z.object({ imported: z.number().int().nonnegative() }),
  },
  /** Opens the file dialog in main and installs the chosen pack; null when the user cancels. */
  'voices:pickPack': {
    input: z.void(),
    output: z.object({ imported: z.number().int().nonnegative() }).nullable(),
  },
  /** Remembers that the user does not want the voice pack prompt in Setup (they can still install it later). */
  'settings:setVoicePackSkipped': {
    input: z.object({ skipped: z.boolean() }),
    output: Settings,
  },
  /** All catalogue samples (so cards render before the pack is installed) and whether the pack is on disk. */
  'voices:list': {
    input: z.void(),
    output: z.object({
      packInstalled: z.boolean(),
      samples: z.array(VoiceSample),
      uploads: z.array(VoiceUpload),
    }),
  },
  /** A playable `app-media://voice-sample/<id>` URL, or `missing` when the pack or the file is not there. */
  'voices:sampleUrl': {
    input: z.object({ id: z.string().min(1) }),
    output: z.union([z.object({ url: z.string() }), z.object({ missing: z.literal(true) })]),
  },
  /** Opens the file dialog in main for the user's own voice clip (wav, mp3 or m4a); null when cancelled. */
  'voices:pickOwn': { input: z.void(), output: z.string().nullable() },
  /** Adds the user's own voice: 5 to 30 s of clear speech; rejects unless the rights are confirmed. */
  'voices:addOwn': {
    input: z.object({
      path: z.string().min(1),
      name: EntryName.optional(),
      rightsConfirmed: z.boolean(),
    }),
    output: VoiceUpload,
  },
  /** Adds a voice recorded in the app (a mono 16-bit wav, 5 to 30 s); same checks and storage as `voices:addOwn`. */
  'voices:addOwnFromRecording': {
    input: z.object({
      data: z.instanceof(Uint8Array).refine((d) => d.byteLength <= MAX_RECORDING_BYTES, {
        message: 'This recording is too large.',
      }),
      name: EntryName.optional(),
      rightsConfirmed: z.boolean(),
    }),
    output: VoiceUpload,
  },
  'voices:renameOwn': {
    input: z.object({ id: z.uuid(), name: EntryName }),
    output: VoiceUpload,
  },
  /** Moves the voice to the trash. */
  'voices:deleteOwn': { input: z.object({ id: z.uuid() }), output: z.void() },
} as const
