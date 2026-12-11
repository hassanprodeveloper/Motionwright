// Adapted from Orca src/renderer/src/components/dictation/use-dictation-controls.ts (MIT, © 2026 Lovecast Inc.).
import { useEffect, useEffectEvent } from 'react'
import type { DictationSettings } from '@shared/dictation/settings'
import { dictationShortcutMode } from '@shared/dictation/shortcut-mode'
import { DICTATION_CONTROL_EVENT, type DictationControlAction } from './control-events'
import { isDictationShortcut } from './shortcut'

type DictationControlHandlers = Record<DictationControlAction, () => void> & {
  escCancels: () => boolean
}

/** Routes the Toggle shortcut, the pill's buttons, the composer mic and Esc to the session controller. */
export function useDictationControls(
  voice: DictationSettings,
  handlers: DictationControlHandlers,
): void {
  const run = useEffectEvent((action: DictationControlAction) => handlers[action]())
  const escCancels = useEffectEvent(() => handlers.escCancels())
  // Auto and Hold own their press and release in `useHoldDictationGesture`.
  const toggleShortcut = voice.enabled && dictationShortcutMode(voice) === 'toggle'

  useEffect(() => {
    if (!toggleShortcut) return
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.isComposing || !isDictationShortcut(event)) return
      event.preventDefault()
      if (!event.repeat) run('toggle')
    }
    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [toggleShortcut])

  // Always listening: with voice off or no model, the mic tap must still reach start, which shows the
  // setup toast (AC-2, AC-3); a failed recording also stays retryable after voice is turned off.
  useEffect(() => {
    const handleControl = (event: Event): void =>
      run((event as CustomEvent<DictationControlAction>).detail)
    document.addEventListener(DICTATION_CONTROL_EVENT, handleControl)
    return () => document.removeEventListener(DICTATION_CONTROL_EVENT, handleControl)
  }, [])

  // Esc cancels a dictation and goes no further, so it can't also interrupt the agent.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.isComposing || event.key !== 'Escape' || event.repeat) return
      if (event.shiftKey || event.ctrlKey || event.metaKey || event.altKey || !escCancels()) return
      event.preventDefault()
      event.stopImmediatePropagation()
      run('cancel')
    }
    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [])
}
