// Adapted from Orca src/renderer/src/components/dictation/microphone-devices.ts (MIT, © 2026 Lovecast Inc.).
export type VoiceMicrophoneDevice = {
  deviceId: string
  label: string
}

export type MicrophoneResolutionKind =
  'system-default' | 'exact' | 'relabeled' | 'missing' | 'unknown'

export type MicrophoneResolution = {
  deviceId: string | null
  kind: MicrophoneResolutionKind
}

export type EnumeratedDevice = Pick<MediaDeviceInfo, 'deviceId' | 'kind' | 'label'>

// Chromium default/communications IDs alias the OS default; pinning them would defeat microphone selection.
const AGGREGATE_DEVICE_IDS = new Set(['default', 'communications'])

const BASE_AUDIO_CONSTRAINTS: MediaTrackConstraints = {
  channelCount: 1,
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
}

export function normalizeMicrophoneDeviceId(deviceId: string | null | undefined): string | null {
  if (typeof deviceId !== 'string') {
    return null
  }
  const trimmed = deviceId.trim()
  if (trimmed.length === 0) {
    return null
  }
  return AGGREGATE_DEVICE_IDS.has(trimmed) ? null : trimmed
}

export function buildAudioCaptureConstraints(
  deviceId: string | null | undefined,
): MediaStreamConstraints {
  const preferredDeviceId = normalizeMicrophoneDeviceId(deviceId)
  if (!preferredDeviceId) {
    return { audio: { ...BASE_AUDIO_CONSTRAINTS } }
  }
  return {
    audio: {
      ...BASE_AUDIO_CONSTRAINTS,
      deviceId: { exact: preferredDeviceId },
    },
  }
}

export function isMicrophoneDeviceConstraintError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false
  }
  const name = 'name' in error ? String(error.name) : ''
  // Why: exact deviceId fails as OverconstrainedError; unplugged devices often surface as NotFoundError.
  return name === 'OverconstrainedError' || name === 'NotFoundError'
}

export function listVoiceMicrophoneDevices(
  devices: readonly EnumeratedDevice[],
): VoiceMicrophoneDevice[] {
  return devices
    .filter(
      (device) =>
        device.kind === 'audioinput' && normalizeMicrophoneDeviceId(device.deviceId) !== null,
    )
    .map((device, index) => ({
      deviceId: device.deviceId.trim(),
      label: device.label.trim() || `Microphone ${index + 1}`,
    }))
}

function findSoleDeviceByLabel(
  devices: readonly VoiceMicrophoneDevice[],
  label: string | null | undefined,
): VoiceMicrophoneDevice | null {
  const wanted = label?.trim().toLowerCase()
  if (!wanted) {
    return null
  }
  const matches = devices.filter((device) => device.label.trim().toLowerCase() === wanted)
  // Why: identical labels (two of the same headset) give no basis to pick one.
  return matches.length === 1 ? (matches[0] ?? null) : null
}

/**
 * Resolves a stored preference against the live device list. Pass `devices: null`
 * when the list could not be read — that is not evidence the device is gone.
 */
export function resolveMicrophoneDevice(args: {
  devices: readonly VoiceMicrophoneDevice[] | null
  preferredDeviceId: string | null | undefined
  preferredDeviceLabel: string | null | undefined
}): MicrophoneResolution {
  const preferredDeviceId = normalizeMicrophoneDeviceId(args.preferredDeviceId)
  if (!preferredDeviceId) {
    return { deviceId: null, kind: 'system-default' }
  }
  // Pre-permission enumeration yields blank placeholders; empty does not prove the device was unplugged.
  if (!args.devices || args.devices.length === 0) {
    return { deviceId: preferredDeviceId, kind: 'unknown' }
  }
  if (args.devices.some((device) => device.deviceId === preferredDeviceId)) {
    return { deviceId: preferredDeviceId, kind: 'exact' }
  }
  // Chromium rotates device IDs per profile/origin; a unique surviving label can repair the preference.
  const relabeled = findSoleDeviceByLabel(args.devices, args.preferredDeviceLabel)
  if (relabeled) {
    return { deviceId: relabeled.deviceId, kind: 'relabeled' }
  }
  return { deviceId: null, kind: 'missing' }
}

export async function enumerateMicrophonesOrNull(
  enumerateDevices: (() => Promise<readonly EnumeratedDevice[]>) | undefined,
): Promise<VoiceMicrophoneDevice[] | null> {
  if (!enumerateDevices) {
    return null
  }
  try {
    return listVoiceMicrophoneDevices(await enumerateDevices())
  } catch {
    return null
  }
}
