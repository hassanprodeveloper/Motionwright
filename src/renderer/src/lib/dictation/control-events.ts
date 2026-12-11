// Adapted from Orca src/renderer/src/components/dictation/dictation-control-events.ts (MIT, © 2026 Lovecast Inc.).
export const DICTATION_CONTROL_EVENT = 'dictation:control'

export type DictationControlAction = 'toggle' | 'start' | 'stop' | 'cancel' | 'retry'

export function dispatchDictationControl(action: DictationControlAction): void {
  document.dispatchEvent(
    new CustomEvent<DictationControlAction>(DICTATION_CONTROL_EVENT, { detail: action }),
  )
}
