// Adapted from Orca src/renderer/src/components/dictation/microphone-devices.ts (MIT, © 2026 Lovecast Inc.).
import {
  normalizeMicrophoneDeviceId,
  resolveMicrophoneDevice,
  type VoiceMicrophoneDevice,
} from './microphone-devices'

export type VoiceMicrophoneSelectOption = {
  value: string
  label: string
  unavailable?: boolean
}
export const SYSTEM_DEFAULT_MICROPHONE_SELECT_VALUE = 'system-default'

export function microphoneDeviceIdFromSelectValue(value: string): string | null {
  if (value === SYSTEM_DEFAULT_MICROPHONE_SELECT_VALUE) {
    return null
  }
  return normalizeMicrophoneDeviceId(value)
}

export function buildVoiceMicrophoneSelectOptions(args: {
  devices: readonly VoiceMicrophoneDevice[]
  /** false until enumeration has produced a usable list */
  devicesKnown: boolean
  preferredDeviceId: string | null | undefined
  preferredDeviceLabel: string | null | undefined
  systemDefaultLabel: string
  unavailableSuffix: string
}): { options: VoiceMicrophoneSelectOption[]; selectedValue: string } {
  const options: VoiceMicrophoneSelectOption[] = [
    {
      value: SYSTEM_DEFAULT_MICROPHONE_SELECT_VALUE,
      label: args.systemDefaultLabel,
    },
    ...args.devices.map((device) => ({
      value: device.deviceId,
      label: device.label,
    })),
  ]

  const resolution = resolveMicrophoneDevice({
    devices: args.devicesKnown ? args.devices : null,
    preferredDeviceId: args.preferredDeviceId,
    preferredDeviceLabel: args.preferredDeviceLabel,
  })

  if (resolution.kind === 'system-default') {
    return { options, selectedValue: SYSTEM_DEFAULT_MICROPHONE_SELECT_VALUE }
  }
  if (resolution.kind === 'exact' || resolution.kind === 'relabeled') {
    return { options, selectedValue: resolution.deviceId ?? SYSTEM_DEFAULT_MICROPHONE_SELECT_VALUE }
  }

  const preferredDeviceId = normalizeMicrophoneDeviceId(args.preferredDeviceId)
  if (!preferredDeviceId) {
    return { options, selectedValue: SYSTEM_DEFAULT_MICROPHONE_SELECT_VALUE }
  }
  const cachedLabel = args.preferredDeviceLabel?.trim()
  const baseLabel = cachedLabel && cachedLabel.length > 0 ? cachedLabel : preferredDeviceId
  // Only an observed device list can justify an unavailable label.
  options.push(
    resolution.kind === 'missing'
      ? {
          value: preferredDeviceId,
          label: `${baseLabel} (${args.unavailableSuffix})`,
          unavailable: true,
        }
      : { value: preferredDeviceId, label: baseLabel },
  )
  return { options, selectedValue: preferredDeviceId }
}
