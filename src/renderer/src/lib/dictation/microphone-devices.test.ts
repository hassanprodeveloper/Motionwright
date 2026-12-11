import { describe, expect, it, vi } from 'vitest'
import {
  buildAudioCaptureConstraints,
  normalizeMicrophoneDeviceId,
  resolveMicrophoneDevice,
} from './microphone-devices'
import { openMicrophoneCaptureStream } from './open-microphone-stream'
import { buildVoiceMicrophoneSelectOptions } from './microphone-select-options'

const stream = { id: 's' } as unknown as MediaStream
const devices = [
  { deviceId: 'a', kind: 'audioinput' as const, label: 'Built-in' },
  { deviceId: 'b', kind: 'audioinput' as const, label: 'USB Mic' },
]

describe('microphone devices', () => {
  it('treats the default aliases and blanks as the system default', () => {
    expect(normalizeMicrophoneDeviceId('default')).toBeNull()
    expect(normalizeMicrophoneDeviceId('  ')).toBeNull()
    expect(normalizeMicrophoneDeviceId(' abc ')).toBe('abc')
    expect(buildAudioCaptureConstraints('default')).toEqual({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    })
  })

  it('resolves exact, relabeled, missing and unknown devices', () => {
    const list = [
      { deviceId: 'a', label: 'Built-in' },
      { deviceId: 'b2', label: 'USB Mic' },
    ]
    const resolve = (id: string, label?: string) =>
      resolveMicrophoneDevice({ devices: list, preferredDeviceId: id, preferredDeviceLabel: label })
    expect(resolve('a').kind).toBe('exact')
    expect(resolve('b', 'usb mic')).toEqual({ deviceId: 'b2', kind: 'relabeled' })
    expect(resolve('x').kind).toBe('missing')
    expect(
      resolveMicrophoneDevice({ devices: null, preferredDeviceId: 'x', preferredDeviceLabel: null })
        .kind,
    ).toBe('unknown')
  })

  it('falls back to the default microphone when the preferred one is gone', async () => {
    const getUserMedia = vi.fn().mockResolvedValue(stream)
    const result = await openMicrophoneCaptureStream({
      preferredDeviceId: 'gone',
      getUserMedia,
      enumerateDevices: async () => devices,
    })
    expect(result.fellBackToDefaultMicrophone).toBe(true)
    expect(getUserMedia).toHaveBeenCalledTimes(1)
  })

  it('retries on the default when the device vanishes between listing and capture', async () => {
    const getUserMedia = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error('x'), { name: 'OverconstrainedError' }))
      .mockResolvedValueOnce(stream)
    const result = await openMicrophoneCaptureStream({
      preferredDeviceId: 'a',
      getUserMedia,
      enumerateDevices: async () => devices,
    })
    expect(result).toMatchObject({ fellBackToDefaultMicrophone: true, usedDeviceId: null })
  })

  it('does not swallow a permission error', async () => {
    const getUserMedia = vi.fn().mockRejectedValue(new Error('NotAllowedError'))
    await expect(
      openMicrophoneCaptureStream({ preferredDeviceId: 'a', getUserMedia }),
    ).rejects.toThrow('NotAllowedError')
  })

  it('lists a missing preferred device as unavailable', () => {
    const { options, selectedValue } = buildVoiceMicrophoneSelectOptions({
      devices: [{ deviceId: 'a', label: 'Built-in' }],
      devicesKnown: true,
      preferredDeviceId: 'gone',
      preferredDeviceLabel: 'Headset',
      systemDefaultLabel: 'System default',
      unavailableSuffix: 'unavailable',
    })
    expect(selectedValue).toBe('gone')
    expect(options.at(-1)).toMatchObject({ label: 'Headset (unavailable)', unavailable: true })
  })
})
