// Adapted from Orca src/renderer/src/components/dictation/use-hold-dictation-gesture.ts (MIT, © 2026 Lovecast Inc.).
import { useCallback, useEffect, useEffectEvent, useRef } from 'react'
import type { DictationSettings } from '@shared/dictation/settings'
import { dictationShortcutMode } from '@shared/dictation/shortcut-mode'
import {
  createHoldDictationReleaseMatcher,
  getReleasedModifier,
  type HoldDictationReleaseMatcher,
} from './hold-release-matcher'
import { isDictationShortcut, isMacPlatform } from './shortcut'

type HoldDictationGestureOptions = {
  canStartDictation: () => boolean
  isDictationUnderway: () => boolean
  voice: DictationSettings
  startDictation: () => Promise<void> | void
  stopDictation: () => Promise<void> | void
}

type ActiveHold = {
  matchesRelease: HoldDictationReleaseMatcher
  pressedAt: number
  /** Latest keydown for this press, key repeat included. */
  lastDownAt: number
  startedDictation: boolean
}

// Auto: a press held this long records until release; a shorter tap leaves dictation running.
const AUTO_HOLD_THRESHOLD_MS = 300

/** Auto and Hold modes: the shortcut records while held. Toggle mode is handled by `useDictationControls`. */
export function useHoldDictationGesture({
  canStartDictation,
  isDictationUnderway,
  voice,
  startDictation,
  stopDictation,
}: HoldDictationGestureOptions): { isHolding: () => boolean } {
  const activeHoldRef = useRef<ActiveHold | null>(null)
  const mode = dictationShortcutMode(voice)
  const enabled = voice.enabled
  // Settings refreshes re-create these inputs; re-running the effect would end a held dictation.
  const start = useEffectEvent(() => void startDictation())
  const stop = useEffectEvent(() => void stopDictation())
  const canStart = useEffectEvent(() => canStartDictation())
  const isUnderway = useEffectEvent(() => isDictationUnderway())

  useEffect(() => {
    if (mode === 'toggle' || !enabled) return

    // Losing the release (blur, hidden, mode change) ends the press; without a release time, key repeat times it.
    const endHold = (releasedAt: number | null = null): void => {
      const hold = activeHoldRef.current
      if (!hold) return
      activeHoldRef.current = null
      const held = (releasedAt ?? hold.lastDownAt) - hold.pressedAt >= AUTO_HOLD_THRESHOLD_MS
      if (mode === 'hold' || (hold.startedDictation && held)) stop()
    }

    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.isComposing || !isDictationShortcut(e)) return
      e.preventDefault()
      e.stopPropagation()
      if (!e.repeat) {
        if (mode === 'auto' && isUnderway()) {
          // A tap started this dictation; the next press ends it.
          activeHoldRef.current = null
          stop()
          return
        }
        const now = performance.now()
        activeHoldRef.current = {
          matchesRelease: createHoldDictationReleaseMatcher(e),
          pressedAt: now,
          lastDownAt: now,
          startedDictation: false,
        }
      }
      const hold = activeHoldRef.current
      if (hold) hold.lastDownAt = performance.now()
      // One dictation per press: key repeat after an automatic stop must not start another.
      if (hold && !hold.startedDictation && canStart()) {
        hold.startedDictation = true
        start()
      }
    }

    const handleKeyUp = (e: KeyboardEvent): void => {
      const hold = activeHoldRef.current
      if (hold && (isDictationShortcut(e) || hold.matchesRelease(e))) {
        // macOS drops the key's keyup while Cmd is held, so no keyup under Cmd times the key.
        const cmdHidesKeyUp = isMacPlatform() && (e.metaKey || getReleasedModifier(e) === 'meta')
        endHold(cmdHidesKeyUp ? null : performance.now())
      }
    }

    const handleVisibilityChange = (): void => {
      if (document.visibilityState !== 'visible') endHold()
    }
    const handleBlur = (): void => endHold()

    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('keyup', handleKeyUp, true)
    window.addEventListener('blur', handleBlur)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      endHold()
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('keyup', handleKeyUp, true)
      window.removeEventListener('blur', handleBlur)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [mode, enabled])

  // True while a held shortcut press is the one recording.
  const isHolding = useCallback(() => activeHoldRef.current?.startedDictation === true, [])
  return { isHolding }
}
