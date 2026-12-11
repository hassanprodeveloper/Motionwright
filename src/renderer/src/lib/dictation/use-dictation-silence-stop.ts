// Adapted from Orca src/renderer/src/components/dictation/use-dictation-silence-stop.ts (MIT, © 2026 Lovecast Inc.).
import { useEffect, useEffectEvent } from 'react'
import { watchDictationSilence, type StopAfterSilenceSeconds } from '@shared/dictation/silence-stop'
import type { DictationToasts } from './toasts'

// A forgotten toggle mic stays open; a held push-to-talk key or button ends the session on release.
export function useDictationSilenceStop(
  toasts: Pick<DictationToasts, 'stoppedAfterSilence'>,
  listening: boolean,
  dictationMode: string | undefined,
  silenceSeconds: StopAfterSilenceSeconds,
  getLastSpeechAt: () => number,
  /** A held shortcut counts as speech: Auto mode records until release, however quiet. */
  isHolding: () => boolean,
  stopDictation: () => void,
): void {
  const watching = listening && dictationMode !== 'hold' && silenceSeconds !== null
  const stopForSilence = useEffectEvent(() => {
    if (silenceSeconds !== null) toasts.stoppedAfterSilence(silenceSeconds)
    stopDictation()
  })

  useEffect(() => {
    if (!watching || silenceSeconds === null) return
    return watchDictationSilence(
      () => (isHolding() ? performance.now() : getLastSpeechAt()),
      () => performance.now(),
      silenceSeconds * 1000,
      () => stopForSilence(),
    )
  }, [watching, silenceSeconds, getLastSpeechAt, isHolding])
}
