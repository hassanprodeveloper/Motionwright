// Adapted from Orca src/renderer/src/components/dictation/DictationController.tsx (MIT, © 2026 Lovecast Inc.).
import { useCallback, useMemo, useRef, useState } from 'react'
import { useToast } from '@astryxdesign/core/Toast'
import {
  canStartDictation,
  createDictationSession,
  isDictationUnderway,
  type DictationSession,
} from '@shared/dictation/session-machine'
import { stopAfterSilenceSeconds } from '@shared/dictation/silence-stop'
import { createDictationStoppedSessions } from '../../lib/dictation/stopped-sessions'
import type { DictationKeptRecording } from '../../lib/dictation/kept-recording'
import { publishDictationMeter } from '../../lib/dictation/meter-store'
import { type DictationPillAnchor } from '../../lib/dictation/pill-anchor'
import { useDictationSettings } from '../../lib/dictation/settings-store'
import type { DictationFailureKind } from '../../lib/dictation/start-error'
import { setLiveText, useDictationStore } from '../../lib/dictation/store'
import { createDictationToasts } from '../../lib/dictation/toasts'
import { useAudioCapture } from '../../lib/dictation/use-audio-capture'
import { useDictationAbandon } from '../../lib/dictation/use-dictation-abandon'
import { useDictationCleanup } from '../../lib/dictation/use-dictation-cleanup'
import { useDictationControls } from '../../lib/dictation/use-dictation-controls'
import { useDictationQueuedSend } from '../../lib/dictation/use-dictation-queued-send'
import { useDictationRetry } from '../../lib/dictation/use-dictation-retry'
import { useDictationSession } from '../../lib/dictation/use-dictation-session'
import { useDictationSilenceStop } from '../../lib/dictation/use-dictation-silence-stop'
import { useDictationSpeechEvents } from '../../lib/dictation/use-dictation-speech-events'
import { useDictationSpeechModelSetup } from '../../lib/dictation/use-dictation-speech-model-setup'
import { useDictationStart } from '../../lib/dictation/use-dictation-start'
import { useHoldDictationGesture } from '../../lib/dictation/use-hold-dictation-gesture'
import { DictationIndicator } from './DictationIndicator'

/** Mounted with the chat composer: owns the session, the mic, the speech events and the pill. */
export function DictationController() {
  const showToast = useToast()
  const toasts = useMemo(() => createDictationToasts(showToast), [showToast])
  const voice = useDictationSettings()
  const dictationState = useDictationStore((s) => s.dictationState)
  const capture = useAudioCapture(publishDictationMeter)
  const sessionRef = useRef<DictationSession>(createDictationSession(`${crypto.randomUUID()}:`))
  // Inserts the current session's finals where dictation started.
  const deliverRef = useRef<((text: string) => void) | null>(null)
  const keptRef = useRef<DictationKeptRecording | null>(null)
  const [stoppedSessions] = useState(createDictationStoppedSessions)
  const [captureLive, setCaptureLive] = useState(false)
  // Holds the composer only while the pill shows.
  const [pillAnchor, setPillAnchor] = useState<DictationPillAnchor | null>(null)
  const [failure, setFailure] = useState<DictationFailureKind | null>(null)
  // A new recording gets a fresh pill (timer and all); a retry keeps the one it failed in.
  const [recordingKey, setRecordingKey] = useState(0)
  const isIdle = useCallback(() => sessionRef.current.phase === 'idle', [])
  const setup = useDictationSpeechModelSetup(voice, isIdle, setPillAnchor)
  const queuedSend = useDictationQueuedSend(sessionRef, keptRef)
  const cleanup = useDictationCleanup(keptRef)

  const deps = {
    sessionRef,
    deliverRef,
    keptRef,
    capture,
    toasts,
    cleanup,
    queuedSend,
    stoppedSessions,
    setPillAnchor,
    setFailure,
    invalidatePendingStart: setup.invalidatePendingStart,
  }
  const session = useDictationSession(deps)
  const ui = useMemo(() => ({ setRecordingKey, setCaptureLive }), [])
  const startDictation = useDictationStart(deps, session, setup, ui)
  const abandonAfterError = useDictationAbandon(deps, session)
  const { dispatch, finishDictationSession, showFailure, cancelDictation, stopDictation } = session

  const retryDictation = useDictationRetry({
    toasts,
    modelId: voice.sttModel || undefined,
    sessionRef,
    keptRef,
    deliverRef,
    dispatch,
    finish: finishDictationSession,
    showFailure,
  })

  const toggleDictation = useCallback(() => {
    // A second press while the model check runs takes the first one back.
    if (setup.hasPendingStart()) return setup.invalidatePendingStart()
    if (isDictationUnderway(sessionRef.current.phase)) void stopDictation()
    else void startDictation()
  }, [startDictation, stopDictation, setup])

  useDictationControls(voice, dictationState, {
    start: () => void startDictation(),
    stop: () => void stopDictation(),
    cancel: cancelDictation,
    toggle: toggleDictation,
    retry: () => void retryDictation(),
    // The error pill leaves Esc to Settings and dialogs; only its ✕ discards the recording.
    escCancels: () => setup.hasPendingStart() || !canStartDictation(sessionRef.current.phase),
  })

  const { isHolding } = useHoldDictationGesture({
    canStartDictation: () => canStartDictation(sessionRef.current.phase),
    isDictationUnderway: () => isDictationUnderway(sessionRef.current.phase),
    voice,
    startDictation,
    stopDictation,
  })

  useDictationSilenceStop(
    toasts,
    dictationState === 'listening',
    voice.dictationMode,
    stopAfterSilenceSeconds(voice),
    capture.getLastSpeechAt,
    isHolding,
    () => void stopDictation(),
  )

  useDictationSpeechEvents({
    currentSessionId: () => sessionRef.current.sessionId,
    onLiveText: setLiveText,
    onFinal: (text) => {
      dispatch({ type: 'final-text' })
      deliverRef.current?.(text)
    },
    onStopped: (sessionId) => stoppedSessions.record(sessionId),
    onError: abandonAfterError,
  })

  return (
    <DictationIndicator
      key={recordingKey}
      captureLive={captureLive}
      anchor={pillAnchor}
      failure={failure}
      queued={queuedSend.queued}
      cleanup={cleanup}
      setup={setup.setupTarget}
      onSetupClose={setup.closeSetup}
      onDeleteFailed={(label) => toasts.deleteFailed(label)}
    />
  )
}
