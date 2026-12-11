// Adapted from Orca src/renderer/src/components/dictation/use-audio-capture.ts (MIT, © 2026 Lovecast Inc.).
import { useCallback, useRef } from 'react'
import { connectCaptureWorklet, createCaptureContext } from './capture-graph'
import { DICTATION_SAMPLE_RATE } from './constants'
import { openMicrophoneCaptureStream } from './open-microphone-stream'
import { StartupAudioBuffer } from './startup-audio-buffer'
import { useAudioCaptureMeter, type DictationMeterPublisher } from './use-audio-capture-meter'
import { useAudioCaptureStopTail, type StopCaptureOptions } from './use-audio-capture-stop-tail'

type StartAudioCaptureOptions = {
  bufferAudio?: boolean
  sessionId?: string
  /** null/undefined = system default input device */
  microphoneDeviceId?: string | null
  /** Cached label, used to re-resolve a device whose id was re-salted */
  microphoneDeviceLabel?: string | null
  /** Fires when the live input device disappears mid-capture */
  onCaptureLost?: () => void
  /** Fires when the host's session accepts no more audio (cloud upload cap) */
  onAudioLimitReached?: () => void
  /** Sees every 16 kHz frame as it's captured, before any buffering */
  onFrame?: (samples: Float32Array) => void
}

export type StartAudioCaptureResult = { fellBackToDefaultMicrophone: boolean }

type Nodes = {
  stream: MediaStream | null
  context: AudioContext | null
  source: MediaStreamAudioSourceNode | null
  processor: AudioWorkletNode | null
  trackLostCleanup: (() => void) | null
}

const closeContext = (context: AudioContext | null): void => {
  if (context && context.state !== 'closed') void context.close()
}

export function useAudioCapture(publishMeter?: DictationMeterPublisher) {
  const nodesRef = useRef<Nodes>({
    stream: null,
    context: null,
    source: null,
    processor: null,
    trackLostCleanup: null,
  })
  const isCapturingRef = useRef(false)
  const startRequestRef = useRef(0)
  const bufferRef = useRef(new StartupAudioBuffer())
  const capturedChunkCountRef = useRef(0)
  const sessionIdRef = useRef('desktop')
  const { resetMeter, measureLevel, getLastSpeechAt } = useAudioCaptureMeter(publishMeter)

  const cleanupCaptureResources = useCallback(() => {
    const nodes = nodesRef.current
    nodes.trackLostCleanup?.()
    nodes.processor?.disconnect()
    nodes.source?.disconnect()
    closeContext(nodes.context)
    nodes.stream?.getTracks().forEach((track) => track.stop())
    nodesRef.current = {
      stream: null,
      context: null,
      source: null,
      processor: null,
      trackLostCleanup: null,
    }
  }, [])

  // The one place a 16 kHz frame leaves capture: the startup buffer or the speech host.
  const deliverFrame = useCallback((samples: Float32Array, onLimit?: () => void) => {
    if (bufferRef.current.buffering) {
      bufferRef.current.append({ samples, sessionId: sessionIdRef.current })
      return
    }
    void window.api.dictation
      .feed(samples, DICTATION_SAMPLE_RATE, sessionIdRef.current)
      .then((limitReached) => limitReached && onLimit?.())
      .catch(() => undefined)
  }, [])

  const start = useCallback(
    async (
      options: StartAudioCaptureOptions = {},
    ): Promise<StartAudioCaptureResult | undefined> => {
      if (isCapturingRef.current) return
      const startRequest = ++startRequestRef.current
      const isStale = (): boolean => startRequestRef.current !== startRequest
      cleanupCaptureResources()
      sessionIdRef.current = options.sessionId ?? 'desktop'
      bufferRef.current.buffering = options.bufferAudio ?? false
      bufferRef.current.reset()
      capturedChunkCountRef.current = 0
      resetMeter()

      const { stream, fellBackToDefaultMicrophone } = await openMicrophoneCaptureStream({
        preferredDeviceId: options.microphoneDeviceId,
        preferredDeviceLabel: options.microphoneDeviceLabel,
        getUserMedia: (constraints) => navigator.mediaDevices.getUserMedia(constraints),
        enumerateDevices: navigator.mediaDevices?.enumerateDevices
          ? () => navigator.mediaDevices.enumerateDevices()
          : undefined,
      })
      if (isStale()) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      nodesRef.current.stream = stream

      let context: AudioContext | null = null
      try {
        context = await createCaptureContext()
        nodesRef.current.context = context
        if (isStale() || nodesRef.current.stream !== stream) {
          closeContext(context)
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        const graph = connectCaptureWorklet(context, stream, (data) => {
          if (!isCapturingRef.current || isStale()) return
          if (data.type === 'level') {
            measureLevel(data)
            return
          }
          capturedChunkCountRef.current += 1
          options.onFrame?.(data.samples)
          deliverFrame(data.samples, options.onAudioLimitReached)
        })
        nodesRef.current.processor = graph.processor
        nodesRef.current.source = graph.source
        isCapturingRef.current = true

        // Device loss ends the track but leaves zero-filled processing alive; stop capture so dictation cannot appear healthy.
        const track = stream.getAudioTracks()[0]
        if (options.onCaptureLost && track) {
          const lost = options.onCaptureLost
          const handleEnded = (): void => {
            if (!isStale() && isCapturingRef.current) lost()
          }
          track.addEventListener('ended', handleEnded)
          nodesRef.current.trackLostCleanup = () => track.removeEventListener('ended', handleEnded)
        }
        return { fellBackToDefaultMicrophone }
      } catch (err) {
        if (!isStale()) {
          cleanupCaptureResources()
          bufferRef.current.discard()
          throw err
        }
        closeContext(context)
        stream.getTracks().forEach((track) => track.stop())
      }
    },
    [cleanupCaptureResources, deliverFrame, measureLevel, resetMeter],
  )

  const flushBufferedAudio = useCallback(
    () =>
      bufferRef.current.flush((samples, sessionId) =>
        window.api.dictation.feed(samples, DICTATION_SAMPLE_RATE, sessionId),
      ),
    [],
  )
  const discardBufferedAudio = useCallback(() => bufferRef.current.discard(), [])
  const getCapturedChunkCount = useCallback(() => capturedChunkCountRef.current, [])

  const stop = useCallback(
    (options: StopCaptureOptions = {}) => {
      startRequestRef.current += 1
      isCapturingRef.current = false
      bufferRef.current.buffering = false
      if (!options.preserveBufferedAudio) bufferRef.current.reset()
      cleanupCaptureResources()
      resetMeter()
    },
    [cleanupCaptureResources, resetMeter],
  )

  const finish = useAudioCaptureStopTail(isCapturingRef, startRequestRef, stop)

  return {
    start,
    stop,
    finish,
    flushBufferedAudio,
    discardBufferedAudio,
    getCapturedChunkCount,
    getLastSpeechAt,
    isCapturingRef,
  }
}
