import type { VoiceUpload } from '@shared/ipc/contract-voices'
import type { IpcOutput } from '@shared/ipc/contract'
import {
  filterVoiceSamples,
  findVoiceSample,
  voiceSampleLabel,
  type VoiceSample,
} from '@shared/voice-samples'

export type VoicesList = IpcOutput<'voices:list'>
export type VoicesFilter = {
  query: string
  gender: 'M' | 'F' | undefined
  useCase: string | undefined
}
export type VoiceCardView = { sample: VoiceSample; canPlay: boolean }
export type VoicesView = { cards: VoiceCardView[]; packMissing: boolean; empty: boolean }

/** Cards to show for the current filters (spec 038). Cards always render; playing needs the pack. */
export function buildVoicesView(list: VoicesList, filter: VoicesFilter): VoicesView {
  const wanted = new Set(filterVoiceSamples(filter).map((v) => v.id))
  const cards = list.samples
    .filter((s) => wanted.has(s.id))
    .map((sample) => ({ sample, canPlay: list.packInstalled }))
  return { cards, packMissing: !list.packInstalled, empty: cards.length === 0 }
}

/** The catalogue id inside a `sample:<id>` voice setting, or undefined for any other value. */
export const sampleIdOf = (setting: string): string | undefined =>
  setting.startsWith('sample:') ? setting.slice(7) : undefined

/** The id inside an `own:<id>` voice setting, or undefined for any other value. */
export const ownIdOf = (setting: string): string | undefined =>
  setting.startsWith('own:') ? setting.slice(4) : undefined

export const ownVoiceLabel = (upload: Pick<VoiceUpload, 'name'>): string =>
  `My voice: ${upload.name}`

const findOwn = (uploads: readonly VoiceUpload[], setting: string): VoiceUpload | undefined =>
  uploads.find((u) => u.id === ownIdOf(setting))

/** A voice setting as words: the sample's or the user's voice label, or the raw value when it is not known. */
export function describeVoiceSetting(
  setting: string,
  uploads: readonly VoiceUpload[] = [],
): string {
  if (!setting) return 'No voice'
  const own = findOwn(uploads, setting)
  if (own) return ownVoiceLabel(own)
  const sample = findVoiceSample(sampleIdOf(setting) ?? '')
  if (sample) return voiceSampleLabel(sample)
  return setting
}

/** The picker is usable once the pack is installed or the user has a voice of their own; otherwise it says what to do. */
export function pickerAvailability(
  list: VoicesList,
): { canChoose: true } | { canChoose: false; reason: string } {
  return list.packInstalled || list.uploads.length > 0
    ? { canChoose: true }
    : { canChoose: false, reason: 'Install the voice pack in Setup to choose a sample voice.' }
}

/** Selector options next to the sample picker: No voice, and the chosen sample if there is one. */
export function voiceChoiceOptions(
  current: string,
  uploads: readonly VoiceUpload[] = [],
): { value: string; label: string }[] {
  const sample = sampleIdOf(current) ? findVoiceSample(sampleIdOf(current) ?? '') : undefined
  const own = findOwn(uploads, current)
  return [
    { value: '', label: 'No voice' },
    ...(sample ? [{ value: current, label: voiceSampleLabel(sample) }] : []),
    ...(own ? [{ value: current, label: ownVoiceLabel(own) }] : []),
  ]
}
