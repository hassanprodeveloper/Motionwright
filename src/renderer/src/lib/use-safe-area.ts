import { useEffect, useState } from 'react'
import type { SafeArea } from '@shared/presets/schema'
import { invoke } from './ipc'

/** The safe area of the preset a generation was made with (its snapshot), or undefined while loading. */
export function useSafeArea(generationId: string): SafeArea | undefined {
  const [loaded, setLoaded] = useState<{ id: string; area: SafeArea } | undefined>()
  useEffect(() => {
    let isCurrent = true
    void invoke('generations:get', { id: generationId })
      .then((g) =>
        g ? invoke('presets:get', { destination: g.destination, generationId }) : undefined,
      )
      .then((p) => isCurrent && p && setLoaded({ id: generationId, area: p.safeArea }))
      .catch(() => undefined)
    return () => {
      isCurrent = false
    }
  }, [generationId])
  return loaded?.id === generationId ? loaded.area : undefined
}
