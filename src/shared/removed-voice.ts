/**
 * The Kokoro preset voices (`af_heart`, `bm_george`, ...) were removed (ADR 0027, spec 058). A brand kit, an old job or
 * a tool call may still name one; it is reported as "Voice no longer available" and the user or agent picks a sample
 * voice (`pack-<id>`) or one of their own voices (`own-<id>`). Nothing is rewritten on disk.
 */
const PRESET_ID = /^[a-z]{2}_[a-z]+$/i

export const isRemovedPresetVoice = (value: unknown): boolean =>
  typeof value === 'string' && PRESET_ID.test(value)

export const VOICE_NO_LONGER_AVAILABLE = 'Voice no longer available'

export const REMOVED_VOICE_MESSAGE =
  'Voice no longer available: that preset voice was removed. Choose a sample voice or one of your own voices.'
