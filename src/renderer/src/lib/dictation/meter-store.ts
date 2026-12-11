// Adapted from Orca src/renderer/src/components/dictation/dictation-meter-store.ts (MIT, © 2026 Lovecast Inc.).
import { useSyncExternalStore } from 'react'
import {
  DEFAULT_DICTATION_METER,
  dictationMeterStatesEqual,
  type DictationMeterState,
} from '@shared/dictation/audio-meter'

let meter: DictationMeterState = DEFAULT_DICTATION_METER
const listeners = new Set<() => void>()

export function publishDictationMeter(next: DictationMeterState): void {
  if (dictationMeterStatesEqual(meter, next)) return
  meter = next
  listeners.forEach((listener) => listener())
}

export function resetDictationMeter(): void {
  publishDictationMeter(DEFAULT_DICTATION_METER)
}

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useDictationMeter(): DictationMeterState {
  return useSyncExternalStore(
    subscribe,
    () => meter,
    () => meter,
  )
}
