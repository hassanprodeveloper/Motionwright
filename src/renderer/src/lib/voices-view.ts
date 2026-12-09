import type { IpcOutput } from '@shared/ipc/contract'
import { PRESET_VOICES } from '@shared/library'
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

/** A voice setting as words: sample label, preset name, or the raw value when it is not known. */
export function describeVoiceSetting(setting: string): string {
  if (!setting) return 'No voice'
  const sample = findVoiceSample(sampleIdOf(setting) ?? '')
  if (sample) return voiceSampleLabel(sample)
  const preset = PRESET_VOICES.find((p) => p.id === setting)
  return preset ? `Preset voice: ${preset.label}` : setting
}

/** The sample picker is usable once the pack is installed; otherwise it says what to do. */
export function pickerAvailability(
  list: VoicesList,
): { canChoose: true } | { canChoose: false; reason: string } {
  return list.packInstalled
    ? { canChoose: true }
    : { canChoose: false, reason: 'Install the voice pack in Setup to choose a sample voice.' }
}

/** Selector options for places that offer presets: No voice, the presets, and the chosen sample if there is one. */
export function presetAndSampleOptions(current: string): { value: string; label: string }[] {
  const sample = sampleIdOf(current) ? findVoiceSample(sampleIdOf(current) ?? '') : undefined
  return [
    { value: '', label: 'No voice' },
    ...PRESET_VOICES.map((v) => ({ value: v.id, label: `${v.label} (${v.language})` })),
    ...(sample ? [{ value: current, label: voiceSampleLabel(sample) }] : []),
  ]
}
