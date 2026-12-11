// Adapted from Orca src/renderer/src/components/settings/voice/use-voice-microphone-test.ts (MIT, © 2026 Lovecast Inc.).

export const MICROPHONE_TEST_MAX_SECONDS = 10

/** RMS above this counts as speech for "Level looks good". */
export const SPEECH_RMS = 0.02

export type MicrophoneTestPhase =
  | { kind: 'idle' }
  | { kind: 'starting' }
  | { kind: 'recording'; seconds: number }
  | { kind: 'playing'; seconds: number; total: number }
  | { kind: 'done'; total: number; heardSpeech: boolean }
  | { kind: 'failed'; error: unknown }

/** The recorded frames as one buffer. */
export function concatFrames(frames: readonly Float32Array[]): Float32Array {
  const samples = new Float32Array(frames.reduce((sum, frame) => sum + frame.length, 0))
  let offset = 0
  for (const frame of frames) {
    samples.set(frame, offset)
    offset += frame.length
  }
  return samples
}

/** 0..1 for the meter bar, from a chunk's RMS. */
export function meterLevel(rms: number): number {
  return Math.max(0, Math.min(1, rms * 8))
}

/** m:ss */
export function clock(seconds: number): string {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}
