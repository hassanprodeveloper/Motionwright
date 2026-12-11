import type { BrandVoice } from '@shared/brand-voice'
import { isRemovedPresetVoice } from '@shared/removed-voice'

/** What a kit voice means for speaking: a voice reference (`pack-<id>`, `own-<id>`), a removed preset, or a recording. */
export type KitVoice =
  { kind: 'ref'; ref: string } | { kind: 'removed'; id: string } | { kind: 'recording'; id: string }

export function kitVoiceOf(voice: BrandVoice): KitVoice {
  if (voice.kind === 'preset') return { kind: 'removed', id: voice.id }
  const id = voice.ref.id
  if (isRemovedPresetVoice(id)) return { kind: 'removed', id }
  return id.startsWith('pack-') || id.startsWith('own-')
    ? { kind: 'ref', ref: id }
    : { kind: 'recording', id }
}
