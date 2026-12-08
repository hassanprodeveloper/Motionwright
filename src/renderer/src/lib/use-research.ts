import { useCallback, useEffect, useState } from 'react'
import type { Settings } from '@shared/settings'
import { invoke } from './ipc'

/** The app-wide web research switch (Settings page). */
export function useSettings() {
  const [settings, setSettings] = useState<Settings | null>(null)
  useEffect(() => {
    let isCurrent = true
    void invoke('settings:get').then((s) => isCurrent && setSettings(s))
    return () => {
      isCurrent = false
    }
  }, [])
  const setResearch = useCallback(async (enabled: boolean) => {
    setSettings(await invoke('settings:setResearch', { enabled }))
  }, [])
  return { settings, setResearch }
}

/** The research switch of one chat: this generation's flag and the app flag it depends on. */
export function useGenerationResearch(id: string) {
  const [app, setApp] = useState(true)
  const [generation, setGeneration] = useState(true)
  useEffect(() => {
    let isCurrent = true
    void Promise.all([invoke('settings:get'), invoke('generations:research', { id })]).then(
      ([settings, own]) => {
        if (!isCurrent) return
        setApp(settings.research.enabled)
        setGeneration(own.enabled)
      },
    )
    return () => {
      isCurrent = false
    }
  }, [id])
  const set = useCallback(
    async (enabled: boolean) => {
      await invoke('generations:setResearch', { id, enabled })
      setGeneration(enabled)
    },
    [id],
  )
  return { app, generation, set }
}
