// Adapted from Orca src/renderer/src/components/settings/voice/use-voice-microphone-test.ts (MIT, © 2026 Lovecast Inc.).
import { useCallback, useEffect, useRef, useState } from 'react'
import { measureDictationAudioChunk } from '@shared/dictation/audio-meter'
import { encodeMonoWav } from './microphone-wav'
import { DICTATION_SAMPLE_RATE } from '../dictation/constants'
import { useRecordingHeard } from './use-recording-heard'
import {
  MICROPHONE_TEST_MAX_SECONDS,
  SPEECH_RMS,
  concatFrames,
  meterLevel,
  type MicrophoneTestPhase,
} from './microphone-test-state'

type Capture = { stream: MediaStream; context: AudioContext; processor: ScriptProcessorNode }

async function openStream(deviceId: string | null): Promise<MediaStream> {
  if (deviceId) {
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: deviceId } } })
    } catch (error) {
      // An unplugged saved device falls back to the system default, as dictation does.
      if (!(error instanceof DOMException) || error.name !== 'OverconstrainedError') throw error
    }
  }
  return navigator.mediaDevices.getUserMedia({ audio: true })
}

/** Records up to ten seconds from the chosen microphone, then plays it back. Nothing leaves the window. */
export function useMicrophoneTest(deviceId: string | null, readyModelId: string | null = null) {
  const [phase, setPhase] = useState<MicrophoneTestPhase>({ kind: 'idle' })
  const [level, setLevel] = useState(0)
  const capture = useRef<Capture | null>(null)
  const frames = useRef<Float32Array[]>([])
  const heardSpeech = useRef(false)
  const clockTimer = useRef<ReturnType<typeof setInterval> | null>(null)
  const autoStop = useRef<ReturnType<typeof setTimeout> | null>(null)
  const audio = useRef<HTMLAudioElement | null>(null)
  const run = useRef(0)
  const { heard, listen, reset } = useRecordingHeard(readyModelId)

  const stopCapture = useCallback(() => {
    if (clockTimer.current) clearInterval(clockTimer.current)
    if (autoStop.current) clearTimeout(autoStop.current)
    clockTimer.current = autoStop.current = null
    const open = capture.current
    capture.current = null
    if (!open) return
    open.processor.onaudioprocess = null
    open.processor.disconnect()
    open.stream.getTracks().forEach((track) => track.stop())
    void open.context.close()
    setLevel(0)
  }, [])

  const releaseAudio = useCallback(() => {
    const current = audio.current
    audio.current = null
    if (!current) return
    current.ontimeupdate = current.onended = null
    current.pause()
    URL.revokeObjectURL(current.src)
  }, [])

  const play = useCallback(() => {
    const current = audio.current
    if (!current) return
    const total = current.duration || 0
    const finish = (): void => setPhase({ kind: 'done', total, heardSpeech: heardSpeech.current })
    current.currentTime = 0
    current.ontimeupdate = () => setPhase({ kind: 'playing', seconds: current.currentTime, total })
    current.onended = finish
    setPhase({ kind: 'playing', seconds: 0, total })
    void current.play().catch(finish)
  }, [])

  const stopRecording = useCallback(() => {
    const rate = capture.current?.context.sampleRate ?? 48_000
    stopCapture()
    const samples = concatFrames(frames.current)
    frames.current = []
    if (samples.length === 0) {
      setPhase({ kind: 'done', total: 0, heardSpeech: false })
      return
    }
    listen(samples, rate)
    const next = new Audio(URL.createObjectURL(encodeMonoWav(samples, rate)))
    audio.current = next
    next.onloadedmetadata = play
    next.onerror = () => setPhase({ kind: 'done', total: 0, heardSpeech: heardSpeech.current })
  }, [listen, play, stopCapture])

  const start = useCallback(async () => {
    const mine = ++run.current
    stopCapture()
    releaseAudio()
    frames.current = []
    heardSpeech.current = false
    reset()
    setPhase({ kind: 'starting' })
    try {
      const stream = await openStream(deviceId)
      if (run.current !== mine) return stream.getTracks().forEach((track) => track.stop())
      const context = new AudioContext({ sampleRate: DICTATION_SAMPLE_RATE })
      const processor = context.createScriptProcessor(4096, 1, 1)
      processor.onaudioprocess = (event) => {
        const chunk = new Float32Array(event.inputBuffer.getChannelData(0))
        const { rms } = measureDictationAudioChunk(chunk)
        frames.current.push(chunk)
        if (rms > SPEECH_RMS) heardSpeech.current = true
        setLevel(meterLevel(rms))
      }
      context.createMediaStreamSource(stream).connect(processor)
      processor.connect(context.destination)
      capture.current = { stream, context, processor }
    } catch (error) {
      if (run.current === mine) setPhase({ kind: 'failed', error })
      return
    }
    const startedAt = performance.now()
    setPhase({ kind: 'recording', seconds: 0 })
    clockTimer.current = setInterval(
      () => setPhase({ kind: 'recording', seconds: (performance.now() - startedAt) / 1000 }),
      250,
    )
    autoStop.current = setTimeout(stopRecording, MICROPHONE_TEST_MAX_SECONDS * 1000)
  }, [deviceId, releaseAudio, reset, stopCapture, stopRecording])

  const skip = useCallback(() => {
    const current = audio.current
    if (current) {
      current.ontimeupdate = current.onended = null
      current.pause()
    }
    setPhase({ kind: 'done', total: current?.duration || 0, heardSpeech: heardSpeech.current })
  }, [])

  useEffect(
    () => () => {
      run.current += 1
      stopCapture()
      releaseAudio()
    },
    [releaseAudio, stopCapture],
  )

  const busy = phase.kind === 'starting' || phase.kind === 'recording' || phase.kind === 'playing'
  return { phase, heard, level, busy, start, stopRecording, play, skip }
}
