// Adapted from Orca src/renderer/src/components/dictation/microphone-devices.ts (MIT, © 2026 Lovecast Inc.).

export type MicrophoneDevice = { deviceId: string; label: string }
export type MicrophoneOption = { value: string; label: string }

export const SYSTEM_DEFAULT_VALUE = '__system_default__'

/** Real inputs only: the browser's "default" and "communications" aliases duplicate a real device. */
export function listMicrophoneDevices(devices: readonly MediaDeviceInfo[]): MicrophoneDevice[] {
  return devices
    .filter(
      (d) =>
        d.kind === 'audioinput' &&
        d.deviceId !== '' &&
        d.deviceId !== 'default' &&
        d.deviceId !== 'communications',
    )
    .map((d, index) => ({ deviceId: d.deviceId, label: d.label || `Microphone ${index + 1}` }))
}

export function microphoneDeviceIdFromValue(value: string): string | null {
  return value === SYSTEM_DEFAULT_VALUE ? null : value
}

type OptionInput = {
  devices: readonly MicrophoneDevice[]
  preferredDeviceId: string | null
  preferredDeviceLabel: string | null
}

/** Whether the saved device is unplugged; before devices are listed it is assumed to be there. */
export function isMicrophoneMissing({
  devices,
  devicesKnown,
  preferredDeviceId,
}: OptionInput & { devicesKnown: boolean }): boolean {
  return (
    devicesKnown &&
    preferredDeviceId !== null &&
    !devices.some((d) => d.deviceId === preferredDeviceId)
  )
}

/** System default, each live device, and the saved one by its cached label while it is unplugged. */
export function microphoneOptions(input: OptionInput & { devicesKnown: boolean }): {
  options: MicrophoneOption[]
  selectedValue: string
} {
  const options: MicrophoneOption[] = [{ value: SYSTEM_DEFAULT_VALUE, label: 'System default' }]
  for (const d of input.devices) options.push({ value: d.deviceId, label: d.label })
  const { preferredDeviceId } = input
  if (preferredDeviceId === null) return { options, selectedValue: SYSTEM_DEFAULT_VALUE }
  if (!input.devices.some((d) => d.deviceId === preferredDeviceId)) {
    const name = input.preferredDeviceLabel || 'Your microphone'
    options.push({
      value: preferredDeviceId,
      label: input.devicesKnown ? `${name} (unavailable)` : name,
    })
  }
  return { options, selectedValue: preferredDeviceId }
}
