// Adapted from Orca src/renderer/src/components/dictation/DictationController.tsx (MIT, © 2026 Lovecast Inc.).
import { useCallback } from 'react'
import type { DictationSessionDeps, useDictationSession } from './use-dictation-session'

/** Drops a session whose engine failed mid-recording, then shows the failure once it has stopped. */
export function useDictationAbandon(
  d: DictationSessionDeps,
  session: Pick<ReturnType<typeof useDictationSession>, 'dispatch' | 'showFailure'>,
) {
  const { sessionRef, toasts, stoppedSessions } = d
  const { stop: stopCapture, discardBufferedAudio } = d.capture
  const { dispatch, showFailure } = session
  return useCallback(
    (sessionId: string, error: string) => {
      const { run } = dispatch({ type: 'abandon' })
      stopCapture()
      discardBufferedAudio()
      void (async () => {
        await window.api.dictation.stop(sessionId).catch(() => undefined)
        await stoppedSessions.wait(sessionId)
        if (sessionRef.current.run !== run) return
        showFailure('transcribe', () => toasts.speechError(error))
      })()
    },
    [dispatch, stopCapture, discardBufferedAudio, stoppedSessions, sessionRef, showFailure, toasts],
  )
}
