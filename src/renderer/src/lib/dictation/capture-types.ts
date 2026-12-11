// Adapted from Orca src/renderer/src/components/dictation/use-audio-capture.ts (MIT, © 2026 Lovecast Inc.).
export type StartAudioCaptureOptions = {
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
