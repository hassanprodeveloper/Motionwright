// Adapted from Orca src/renderer/src/components/dictation/DictationController.tsx (MIT, © 2026 Lovecast Inc.).
import { useCallback, useRef } from 'react'
import { canStartDictation } from '@shared/dictation/session-machine'
import { createDictationKeptRecording } from './kept-recording'
import { captureInsertionTarget } from './insertion-target'
import { dictationPillAnchorFor } from './pill-anchor'
import { refreshDictationSettings } from './settings-store'
import { dictationStartFailureKind } from './start-error'
import { createDictationTranscriptDelivery } from './transcript-delivery'
import { shouldHoldForCleanup } from './use-dictation-cleanup'
import type { DictationSessionDeps, useDictationSession } from './use-dictation-session'
import type { useDictationSpeechModelSetup } from './use-dictation-speech-model-setup'

type Session = ReturnType<typeof useDictationSession>
type Setup = ReturnType<typeof useDictationSpeechModelSetup>

/** Start: checks, opens the mic and buffers while the engine loads, then drains the buffer into it. */
export function useDictationStart(
  d: DictationSessionDeps,
  session: Session,
  setup: Pick<Setup, 'readyToRecord'>,
  ui: {
    setRecordingKey: (update: (key: number) => number) => void
    setCaptureLive: (v: boolean) => void
  },
) {
  const { sessionRef, deliverRef, keptRef, toasts, stoppedSessions, setPillAnchor } = d
  const { start: startCapture, stop: stopCapture } = d.capture
  const { flushBufferedAudio, discardBufferedAudio } = d.capture
  const { dispatch, finishDictationSession, stopDictation, showFailure } = session
  const { readyToRecord } = setup
  // Push-to-talk restarts per utterance; report a missing preferred microphone once per preference.
  const micFallbackNotifiedForRef = useRef<string | null>(null)

  return useCallback(async () => {
    if (!canStartDictation(sessionRef.current.phase)) return
    const voice = await refreshDictationSettings()
    if (!voice.enabled) return toasts.disabled()
    if (!voice.sttModel) return toasts.noModel()
    if (!(await readyToRecord(voice)) || !canStartDictation(sessionRef.current.phase)) return

    const { run, sessionId } = dispatch({ type: 'start' })
    if (sessionId === null) return
    const isCurrent = (): boolean => sessionRef.current.run === run
    const insertionTarget = captureInsertionTarget()
    const deliver = createDictationTranscriptDelivery(toasts, shouldHoldForCleanup())
    deliverRef.current = (text) => deliver(text, insertionTarget)
    const kept = createDictationKeptRecording(insertionTarget, deliver)
    keptRef.current = kept
    ui.setRecordingKey((key) => key + 1)
    ui.setCaptureLive(false)
    setPillAnchor(dictationPillAnchorFor(insertionTarget))

    // A stop that arrived while starting is still this run's stop.
    const stopQueued = (): boolean => isCurrent() && sessionRef.current.phase === 'stopping'
    const releaseStart = async (engineStarted: boolean, captureStarted = true): Promise<void> => {
      discardBufferedAudio()
      if (captureStarted) stopCapture()
      if (engineStarted) {
        await window.api.dictation.cancel(sessionId).catch(() => undefined)
        void stoppedSessions.wait(sessionId)
      }
    }

    let captureStarted = false
    try {
      // Capture and buffer before slow worker startup so speech during model load is retained.
      const result = await startCapture({
        bufferAudio: true,
        sessionId,
        microphoneDeviceId: voice.microphoneDeviceId,
        microphoneDeviceLabel: voice.microphoneDeviceLabel,
        onFrame: kept.keep,
        onCaptureLost: () => {
          if (!isCurrent()) return
          toasts.microphoneDisconnected()
          void stopDictation()
        },
        onAudioLimitReached: () => {
          kept.reachedHostLimit()
          if (!isCurrent()) return
          toasts.cloudLimit()
          void stopDictation()
        },
      })
      captureStarted = true
      if (result?.fellBackToDefaultMicrophone) {
        // Suppress fallback notices when a queued stop will tear down this startup capture.
        if (!stopQueued() && micFallbackNotifiedForRef.current !== voice.microphoneDeviceId) {
          micFallbackNotifiedForRef.current = voice.microphoneDeviceId
          toasts.microphoneFallback()
        }
      } else {
        micFallbackNotifiedForRef.current = null
      }
      if (stopQueued()) stopCapture({ preserveBufferedAudio: true })
      if (!isCurrent()) return await releaseStart(false)
      ui.setCaptureLive(true)

      await window.api.dictation.start(voice.sttModel, sessionId)
      if (!isCurrent()) return await releaseStart(true)
      await flushBufferedAudio()
      if (!isCurrent()) return await releaseStart(true)
      if (dispatch({ type: 'engine-ready' }).phase === 'stopping') {
        await finishDictationSession(sessionRef.current)
      }
    } catch (err) {
      if (!isCurrent()) return
      await releaseStart(true, captureStarted)
      if (!isCurrent()) return
      const message = String(err)
      if (message.includes('dictation_canceled')) {
        dispatch({ type: 'cancel' })
        return
      }
      showFailure(dictationStartFailureKind(message), () => toasts.startError(message))
    }
  }, [
    sessionRef,
    deliverRef,
    keptRef,
    toasts,
    stoppedSessions,
    setPillAnchor,
    ui,
    startCapture,
    stopCapture,
    flushBufferedAudio,
    discardBufferedAudio,
    dispatch,
    finishDictationSession,
    stopDictation,
    showFailure,
    readyToRecord,
  ])
}
