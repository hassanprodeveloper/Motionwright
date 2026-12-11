// Adapted from Orca src/renderer/src/components/settings/voice/use-voice-microphone-test.ts (MIT, © 2026 Lovecast Inc.).
import { useCallback, useRef, useState } from 'react'
import { onEvent } from '../ipc'
import { transcribeRecording } from './transcribe-recording'

/** What the speech model made of the recording; absent when no model is ready. */
export type MicrophoneTestHeard =
  { kind: 'listening' } | { kind: 'heard'; text: string } | { kind: 'failed' }

/** Asks the ready model what a test recording said; a newer run or `reset` drops older answers. */
export function useRecordingHeard(readyModelId: string | null) {
  const [heard, setHeard] = useState<MicrophoneTestHeard | null>(null)
  const run = useRef(0)
  const reset = useCallback(() => {
    run.current += 1
    setHeard(null)
  }, [])
  const listen = useCallback(
    (samples: Float32Array, sampleRate: number) => {
      if (!readyModelId) return
      const mine = ++run.current
      setHeard({ kind: 'listening' })
      void transcribeRecording(readyModelId, samples, sampleRate, {
        bridge: window.api.dictation,
        subscribe: (listener) => onEvent('dictation:event', listener),
        sessionId: `voice-microphone-test-${crypto.randomUUID()}`,
      }).then(
        (text) => run.current === mine && setHeard({ kind: 'heard', text }),
        () => run.current === mine && setHeard({ kind: 'failed' }),
      )
    },
    [readyModelId],
  )
  return { heard, listen, reset }
}
