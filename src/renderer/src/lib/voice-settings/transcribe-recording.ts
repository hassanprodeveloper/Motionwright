// Adapted from Orca src/renderer/src/components/settings/voice/use-voice-microphone-test.ts (MIT, © 2026 Lovecast Inc.).
import type { DictationEvent } from '@shared/dictation/types'

export type TranscribeDeps = {
  bridge: {
    start: (modelId: string, sessionId: string) => Promise<void>
    feed: (samples: Float32Array, sampleRate: number, sessionId: string) => Promise<boolean>
    stop: (sessionId: string) => Promise<void>
    cancel: (sessionId: string) => Promise<void>
  }
  subscribe: (listener: (event: DictationEvent) => void) => () => void
  sessionId: string
}

/** Runs a recording through a throwaway speech session and returns the words the model heard. */
export async function transcribeRecording(
  modelId: string,
  samples: Float32Array,
  sampleRate: number,
  { bridge, subscribe, sessionId }: TranscribeDeps,
): Promise<string> {
  const finals: string[] = []
  let sessionError: string | null = null
  const unsubscribe = subscribe((event) => {
    if (event.type === 'ready' || event.sessionId !== sessionId) return
    if (event.type === 'final' && event.text) finals.push(event.text)
    // A failed decode or cloud upload still lets the stop resolve; the error arrives as an event.
    else if (event.type === 'error') sessionError = event.error
  })
  try {
    await bridge.start(modelId, sessionId)
    await bridge.feed(samples, sampleRate, sessionId)
    // Finals and errors are sent before the stop resolves.
    await bridge.stop(sessionId)
  } catch (error) {
    await bridge.cancel(sessionId).catch(() => undefined)
    throw error
  } finally {
    unsubscribe()
  }
  if (sessionError !== null) throw new Error(sessionError)
  return finals.join(' ').trim()
}
