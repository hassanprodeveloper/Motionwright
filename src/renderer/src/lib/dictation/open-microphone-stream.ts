// Adapted from Orca src/renderer/src/components/dictation/microphone-devices.ts (MIT, © 2026 Lovecast Inc.).
import {
  enumerateMicrophonesOrNull,
  normalizeMicrophoneDeviceId,
  resolveMicrophoneDevice,
  buildAudioCaptureConstraints,
  isMicrophoneDeviceConstraintError,
  type EnumeratedDevice,
} from './microphone-devices'

export type OpenMicrophoneCaptureStreamResult = {
  stream: MediaStream
  fellBackToDefaultMicrophone: boolean
  usedDeviceId: string | null
}

export async function openMicrophoneCaptureStream(args: {
  preferredDeviceId: string | null | undefined
  preferredDeviceLabel?: string | null
  getUserMedia: (constraints: MediaStreamConstraints) => Promise<MediaStream>
  enumerateDevices?: () => Promise<readonly EnumeratedDevice[]>
}): Promise<OpenMicrophoneCaptureStreamResult> {
  const preferredDeviceId = normalizeMicrophoneDeviceId(args.preferredDeviceId)
  if (!preferredDeviceId) {
    return {
      stream: await args.getUserMedia(buildAudioCaptureConstraints(null)),
      fellBackToDefaultMicrophone: false,
      usedDeviceId: null,
    }
  }

  const resolution = resolveMicrophoneDevice({
    devices: await enumerateMicrophonesOrNull(args.enumerateDevices),
    preferredDeviceId,
    preferredDeviceLabel: args.preferredDeviceLabel,
  })

  // Skip known-missing devices before getUserMedia so its failure round-trip cannot clip speech.
  if (resolution.kind === 'missing') {
    return {
      stream: await args.getUserMedia(buildAudioCaptureConstraints(null)),
      fellBackToDefaultMicrophone: true,
      usedDeviceId: null,
    }
  }

  const targetDeviceId = resolution.deviceId ?? preferredDeviceId
  try {
    const stream = await args.getUserMedia(buildAudioCaptureConstraints(targetDeviceId))
    return { stream, fellBackToDefaultMicrophone: false, usedDeviceId: targetDeviceId }
  } catch (error) {
    // Why: still needed — the device can vanish between enumeration and capture.
    if (!isMicrophoneDeviceConstraintError(error)) {
      throw error
    }
    return {
      stream: await args.getUserMedia(buildAudioCaptureConstraints(null)),
      fellBackToDefaultMicrophone: true,
      usedDeviceId: null,
    }
  }
}
