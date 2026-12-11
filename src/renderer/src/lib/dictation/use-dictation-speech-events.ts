// Adapted from Orca src/renderer/src/components/dictation/use-dictation-speech-events.ts (MIT, © 2026 Lovecast Inc.).
import { useEffect, useEffectEvent, useRef } from 'react'
import { DictationTranscript } from '@shared/dictation/transcript'
import { onEvent } from '../ipc'
import type { DictationLiveText } from './store'

type DictationSpeechEventHandlers = {
  /** Text events are dropped unless they belong to this session. */
  currentSessionId: () => string | null
  /** The session's words so far, after every partial or final. */
  onLiveText: (text: DictationLiveText) => void
  onFinal: (text: string) => void
  onStopped: (sessionId: string) => void
  onError: (sessionId: string, error: string) => void
}

export function useDictationSpeechEvents(handlers: DictationSpeechEventHandlers): void {
  const liveRef = useRef<{
    sessionId: string
    transcript: DictationTranscript
    speechPending: boolean
  } | null>(null)
  const isCurrent = useEffectEvent((sessionId: string) => sessionId === handlers.currentSessionId())
  const onLiveEvent = useEffectEvent(
    (
      sessionId: string,
      event: { type: 'partial' | 'final'; text: string } | { type: 'pending'; pending: boolean },
    ) => {
      if (liveRef.current?.sessionId !== sessionId) {
        liveRef.current = { sessionId, transcript: new DictationTranscript(), speechPending: false }
      }
      const live = liveRef.current
      if (event.type === 'pending') live.speechPending = event.pending
      else live.transcript.accept(event)
      const { committed, tentative } = live.transcript.snapshot()
      handlers.onLiveText({ committed, tentative, speechPending: live.speechPending })
    },
  )
  const onFinal = useEffectEvent(handlers.onFinal)
  const onStopped = useEffectEvent(handlers.onStopped)
  const onError = useEffectEvent(handlers.onError)

  useEffect(
    () =>
      onEvent('dictation:event', (event) => {
        if (event.type === 'stopped') return onStopped(event.sessionId)
        if (event.type === 'ready' || !isCurrent(event.sessionId)) return
        if (event.type === 'partial') onLiveEvent(event.sessionId, event)
        else if (event.type === 'pending') onLiveEvent(event.sessionId, event)
        else if (event.type === 'error') onError(event.sessionId, event.error)
        else if (event.text) {
          onLiveEvent(event.sessionId, event)
          onFinal(event.text)
        }
      }),
    [],
  )
}
