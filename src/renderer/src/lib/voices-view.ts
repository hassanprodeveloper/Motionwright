import type { IpcOutput } from '@shared/ipc/contract'
import { filterVoiceSamples, type VoiceSample } from '@shared/voice-samples'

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
