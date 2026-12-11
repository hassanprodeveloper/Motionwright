// Adapted from Orca src/renderer/src/components/dictation/DictationController.tsx (MIT, © 2026 Lovecast Inc.).
import { useCallback, type RefObject } from 'react'
import {
  transitionDictationSession,
  type DictationSession,
  type DictationSessionEvent,
} from '@shared/dictation/session-machine'
import type { useAudioCapture } from './use-audio-capture'
import type { DictationStoppedSessions } from './stopped-sessions'
import { canRetryDictation, type DictationKeptRecording } from './kept-recording'
import type { DictationFailureKind } from './start-error'
import type { DictationToasts } from './toasts'
import { NO_DICTATION_LIVE_TEXT, setDictationState, setLiveText } from './store'
import type { DictationPillAnchor } from './pill-anchor'
import type { useDictationCleanup } from './use-dictation-cleanup'
import type { useDictationQueuedSend } from './use-dictation-queued-send'

export type DictationSessionDeps = {
  sessionRef: RefObject<DictationSession>
  /** Inserts the current session's finals where dictation started. */
  deliverRef: RefObject<((text: string) => void) | null>
  /** The session's audio, kept until it lands, is retried, dismissed or replaced. */
  keptRef: RefObject<DictationKeptRecording | null>
  capture: ReturnType<typeof useAudioCapture>
  toasts: DictationToasts
  cleanup: ReturnType<typeof useDictationCleanup>
  queuedSend: ReturnType<typeof useDictationQueuedSend>
  stoppedSessions: DictationStoppedSessions
  setPillAnchor: (anchor: DictationPillAnchor | null) => void
  setFailure: (kind: DictationFailureKind | null) => void
  invalidatePendingStart: () => void
}

/** The session's lifecycle: transitions, finish, failure, stop and cancel. */
export function useDictationSession(d: DictationSessionDeps) {
  const { sessionRef, deliverRef, keptRef, toasts, stoppedSessions, invalidatePendingStart } = d
  const { stop: stopCapture, finish: finishCapture } = d.capture
  const { getCapturedChunkCount } = d.capture
  const { clear: clearQueuedSend, release: releaseQueuedSend } = d.queuedSend
  const { land: landCleanup, interrupt: interruptCleanup } = d.cleanup
  const { setPillAnchor, setFailure } = d

  const dispatch = useCallback(
    (event: DictationSessionEvent): DictationSession => {
      const previous = sessionRef.current
      const next = transitionDictationSession(previous, event)
      sessionRef.current = next
      if (next.sessionId === null) deliverRef.current = null
      if (next.sessionId !== previous.sessionId) setLiveText(NO_DICTATION_LIVE_TEXT)
      if (next.phase !== previous.phase) {
        setDictationState(next.phase)
        if (next.phase === 'idle') {
          setPillAnchor(null)
          keptRef.current = null
        }
        if (next.phase === 'idle' || next.phase === 'error') clearQueuedSend()
        if (next.phase !== 'error') setFailure(null)
      }
      return next
    },
    [sessionRef, deliverRef, keptRef, setPillAnchor, setFailure, clearQueuedSend],
  )

  const finishDictationSession = useCallback(
    async ({ run, sessionId }: DictationSession, beforeEnd?: () => void) => {
      if (sessionId === null) return
      await finishCapture()
      // A speech error during the tail already tore this session down; a newer one may be current now.
      if (sessionRef.current.run !== run) return
      try {
        await window.api.dictation.stop(sessionId)
      } catch {
        // Swallow stop errors: the worker may already be torn down.
      }
      // Main stop completion can precede renderer final-text IPC; wait for this session's stopped event before accepting the next run.
      await stoppedSessions.wait(sessionId)
      if (sessionRef.current.run !== run) return
      if (!sessionRef.current.heardFinalText && getCapturedChunkCount() > 0) {
        toasts.noSpeechDetected()
      }
      beforeEnd?.()
      await landCleanup()
      await releaseQueuedSend(run)
      if (sessionRef.current.run === run) dispatch({ type: 'ended' })
    },
    [
      dispatch,
      finishCapture,
      getCapturedChunkCount,
      stoppedSessions,
      releaseQueuedSend,
      landCleanup,
      sessionRef,
      toasts,
    ],
  )

  /** The error pill when the recording can be retried; otherwise the toast, as nothing is left to retry. */
  const showFailure = useCallback(
    (kind: DictationFailureKind | null, showToast: () => void) => {
      interruptCleanup()
      dispatch({ type: 'fail' })
      if (kind && canRetryDictation(keptRef.current)) {
        setFailure(kind)
        return
      }
      showToast()
      dispatch({ type: 'ended' })
    },
    [dispatch, interruptCleanup, keptRef, setFailure],
  )

  // Words that already landed stay; the engine drops the rest instead of transcribing it.
  const cancelDictation = useCallback(() => {
    // ✕ while cleaning up skips cleanup; the words then land as heard.
    if (interruptCleanup()) return
    invalidatePendingStart()
    if (sessionRef.current.phase === 'error') {
      dispatch({ type: 'ended' })
      return
    }
    const previous = sessionRef.current
    if (dispatch({ type: 'cancel' }) === previous || previous.sessionId === null) return
    stopCapture()
    void window.api.dictation.cancel(previous.sessionId).catch(() => undefined)
    void stoppedSessions.wait(previous.sessionId)
  }, [dispatch, stopCapture, stoppedSessions, invalidatePendingStart, interruptCleanup, sessionRef])

  const stopDictation = useCallback(async () => {
    invalidatePendingStart()
    const previous = sessionRef.current
    const next = dispatch({ type: 'stop' })
    if (next === previous) return
    if (previous.phase === 'starting') {
      // Startup finishes once the engine is up, so the buffered words land.
      void finishCapture({ preserveBufferedAudio: true })
      return
    }
    await finishDictationSession(next)
  }, [dispatch, finishCapture, finishDictationSession, invalidatePendingStart, sessionRef])

  return {
    dispatch,
    finishDictationSession,
    showFailure,
    cancelDictation,
    stopDictation,
  }
}
