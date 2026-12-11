// Adapted from Orca src/renderer/src/components/dictation/use-audio-capture.ts (MIT, © 2026 Lovecast Inc.).
import { DICTATION_METER_WINDOW_MS } from '@shared/dictation/audio-meter'
import captureWorkletUrl from './capture-worklet?worker&url'
import {
  DICTATION_CAPTURE_WORKLET_NAME,
  type DictationCaptureWorkletMessage,
  type DictationCaptureWorkletOptions,
} from './capture-worklet-protocol'
import { DICTATION_FRAME_SAMPLES, DICTATION_SAMPLE_RATE } from './constants'

const CAPTURE_WORKLET_OPTIONS: DictationCaptureWorkletOptions = {
  outputSampleRate: DICTATION_SAMPLE_RATE,
  frameSamples: DICTATION_FRAME_SAMPLES,
  levelWindowMs: DICTATION_METER_WINDOW_MS,
}

export type CaptureGraph = {
  context: AudioContext
  source: MediaStreamAudioSourceNode | null
  processor: AudioWorkletNode | null
}

/** An AudioContext at the hardware rate (forcing 16 kHz can produce macOS microphone silence), ready for the worklet. */
export async function createCaptureContext(): Promise<AudioContext> {
  const context = new AudioContext()
  // Explicitly resume because Chromium may suspend it pending a user gesture.
  await Promise.all([
    context.state === 'suspended' ? context.resume() : undefined,
    context.audioWorklet.addModule(captureWorkletUrl),
  ])
  return context
}

/** Wires the mic stream through the worklet (mono downmix; 16 kHz frames and a level per meter window). */
export function connectCaptureWorklet(
  context: AudioContext,
  stream: MediaStream,
  onMessage: (message: DictationCaptureWorkletMessage) => void,
): { source: MediaStreamAudioSourceNode; processor: AudioWorkletNode } {
  const source = context.createMediaStreamSource(stream)
  const processor = new AudioWorkletNode(context, DICTATION_CAPTURE_WORKLET_NAME, {
    channelCount: 1,
    channelCountMode: 'explicit',
    processorOptions: CAPTURE_WORKLET_OPTIONS,
  })
  processor.port.onmessage = ({ data }: MessageEvent<DictationCaptureWorkletMessage>) =>
    onMessage(data)
  source.connect(processor)
  processor.connect(context.destination)
  return { source, processor }
}
