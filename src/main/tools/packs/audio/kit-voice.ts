import type { BrandVoice } from '@shared/brand-voice'

const PACK_PREFIX = 'pack-'

/** `pack-<id>` is the voice-pack sample of preset `<id>`; any other id is returned unchanged. */
export const presetOfPackId = (id: string): string =>
  id.startsWith(PACK_PREFIX) ? id.slice(PACK_PREFIX.length) : id

/** The preset a kit voice speaks with, or undefined when it is a recording element (AC-35). */
export const kitPresetId = (voice: BrandVoice): string | undefined => {
  if (voice.kind === 'preset') return voice.id
  return voice.ref.id.startsWith(PACK_PREFIX) ? presetOfPackId(voice.ref.id) : undefined
}
