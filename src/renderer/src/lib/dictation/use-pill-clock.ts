// Adapted from Orca src/renderer/src/components/dictation/DictationIndicator.tsx (MIT, © 2026 Lovecast Inc.).
import { useEffect, useRef, useState } from 'react'
import { useDictationSettings } from './settings-store'
import { loadSpeechCatalog } from './speech-model-update-check'

/** Seconds since `running` first turned on; holds still once it turns off. */
export function useElapsedSeconds(running: boolean): number {
  const startedAtRef = useRef<number | null>(null)
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    if (!running) return
    startedAtRef.current ??= performance.now()
    const startedAt = startedAtRef.current
    // Measured from the start, so ticks skipped while the window is hidden don't drift it.
    const id = window.setInterval(
      () => setSeconds(Math.floor((performance.now() - startedAt) / 1000)),
      250,
    )
    return () => window.clearInterval(id)
  }, [running])
  return seconds
}

export function useIsCloudModel(): boolean {
  const modelId = useDictationSettings().sttModel
  const [cloud, setCloud] = useState(false)
  useEffect(() => {
    let current = true
    void loadSpeechCatalog().then((catalog) => {
      if (current) setCloud(catalog.some((m) => m.id === modelId && m.provider !== 'local'))
    })
    return () => {
      current = false
    }
  }, [modelId])
  return cloud
}

// The pill remounts per recording, so a flag left on from the last one never shows early.
export function useDelayedFlag(on: boolean, delayMs: number): boolean {
  const [delayed, setDelayed] = useState(false)
  useEffect(() => {
    if (!on) return
    const id = window.setTimeout(() => setDelayed(true), delayMs)
    return () => window.clearTimeout(id)
  }, [on, delayMs])
  return on && delayed
}
