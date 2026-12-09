/**
 * The Kokoro preset voices (`af_heart`, `bm_george`, ...) were removed in spec 038. Old files may still name one.
 * Reading such a file maps the voice to "none chosen" and keeps the old id in `removedVoice`, so the UI can say
 * "Voice no longer available" and offer a replacement. Nothing is rewritten on disk until the user saves.
 */
const PRESET_ID = /^[a-z]{2}_[a-z]+$/i

export const isRemovedPresetVoice = (value: unknown): boolean =>
  typeof value === 'string' && PRESET_ID.test(value)

export const REMOVED_VOICE_MESSAGE =
  'That preset voice was removed. Choose a sample voice or one of your narration recordings.'

const withoutFlag = (raw: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(Object.entries(raw).filter(([k]) => k !== 'removedVoice'))

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/** Generation settings read from disk: a removed preset becomes null plus `removedVoice`; choosing a voice clears the flag. */
export function migrateSettingsVoice(raw: unknown): unknown {
  if (!isRecord(raw)) return raw
  if (isRemovedPresetVoice(raw['voice'])) return { ...raw, voice: null, removedVoice: raw['voice'] }
  if (raw['voice'] != null && 'removedVoice' in raw) {
    return withoutFlag(raw)
  }
  return raw
}

/** A brand kit read from disk: same idea, the voice lives in `voice.id`. */
export function migrateKitVoice(raw: unknown): unknown {
  if (!isRecord(raw)) return raw
  const voice = raw['voice']
  if (isRecord(voice) && isRemovedPresetVoice(voice['id']))
    return { ...raw, voice: null, removedVoice: voice['id'] }
  if (voice != null && 'removedVoice' in raw) {
    return withoutFlag(raw)
  }
  return raw
}
