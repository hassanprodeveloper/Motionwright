// Adapted from Orca src/renderer/src/components/dictation/microphone-devices.ts (MIT, © 2026 Lovecast Inc.).
import { describe, expect, it } from 'vitest'
import {
  SYSTEM_DEFAULT_VALUE,
  isMicrophoneMissing,
  listMicrophoneDevices,
  microphoneDeviceIdFromValue,
  microphoneOptions,
} from './microphone-devices'

const info = (kind: string, deviceId: string, label = ''): MediaDeviceInfo =>
  ({ kind, deviceId, label }) as MediaDeviceInfo
const devices = [{ deviceId: 'a', label: 'Desk mic' }]

describe('listMicrophoneDevices', () => {
  it('keeps real inputs and names unlabeled ones', () => {
    const list = listMicrophoneDevices([
      info('audioinput', 'default', 'Default'),
      info('audioinput', 'a', 'Desk mic'),
      info('audioinput', 'b'),
      info('audiooutput', 'c', 'Speakers'),
    ])
    expect(list).toEqual([
      { deviceId: 'a', label: 'Desk mic' },
      { deviceId: 'b', label: 'Microphone 2' },
    ])
  })
})

describe('microphoneOptions', () => {
  it('selects the system default when nothing is saved', () => {
    const { options, selectedValue } = microphoneOptions({
      devices,
      devicesKnown: true,
      preferredDeviceId: null,
      preferredDeviceLabel: null,
    })
    expect(selectedValue).toBe(SYSTEM_DEFAULT_VALUE)
    expect(options.map((o) => o.label)).toEqual(['System default', 'Desk mic'])
    expect(microphoneDeviceIdFromValue(SYSTEM_DEFAULT_VALUE)).toBeNull()
    expect(microphoneDeviceIdFromValue('a')).toBe('a')
  })
  it('keeps the label of an unplugged saved device', () => {
    const input = {
      devices,
      devicesKnown: true,
      preferredDeviceId: 'gone',
      preferredDeviceLabel: 'USB mic',
    }
    expect(isMicrophoneMissing(input)).toBe(true)
    const { options, selectedValue } = microphoneOptions(input)
    expect(selectedValue).toBe('gone')
    expect(options.at(-1)).toEqual({ value: 'gone', label: 'USB mic (unavailable)' })
  })
  it('does not call a saved device missing before the list is known', () => {
    const { options } = microphoneOptions({
      devices: [],
      devicesKnown: false,
      preferredDeviceId: 'a',
      preferredDeviceLabel: 'Desk mic',
    })
    expect(options.at(-1)).toEqual({ value: 'a', label: 'Desk mic' })
  })
})
