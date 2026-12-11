// Adapted from Orca src/renderer/src/components/settings/voice/use-voice-microphone-devices.ts (MIT, © 2026 Lovecast Inc.).
import { useCallback, useEffect, useRef, useState } from 'react'
import { listMicrophoneDevices, type MicrophoneDevice } from './microphone-devices'

const sameList = (a: readonly MicrophoneDevice[], b: readonly MicrophoneDevice[]): boolean =>
  a.length === b.length &&
  a.every((d, i) => d.deviceId === b[i]?.deviceId && d.label === b[i].label)

/** The live microphone list, rescanned on devicechange and whenever `rescanKey` changes. */
export function useMicrophoneDevices(rescanKey: unknown) {
  const [devices, setDevices] = useState<MicrophoneDevice[]>([])
  const [devicesKnown, setDevicesKnown] = useState(false)
  // Bluetooth emits repeated devicechange events; reject stale enumeration results.
  const generation = useRef(0)

  const refreshDevices = useCallback(async (): Promise<void> => {
    const mine = ++generation.current
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) return
    let next: MicrophoneDevice[] = []
    try {
      next = listMicrophoneDevices(await navigator.mediaDevices.enumerateDevices())
    } catch {
      next = []
    }
    if (generation.current !== mine) return
    setDevicesKnown(next.length > 0)
    setDevices((cur) => (sameList(cur, next) ? cur : next))
  }, [])

  useEffect(() => {
    void refreshDevices()
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.addEventListener) return
    const onChange = (): void => void refreshDevices()
    navigator.mediaDevices.addEventListener('devicechange', onChange)
    return () => navigator.mediaDevices.removeEventListener('devicechange', onChange)
  }, [refreshDevices, rescanKey])

  return { devices, devicesKnown, refreshDevices }
}
