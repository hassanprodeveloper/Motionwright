import { useCallback, useEffect, useState } from 'react'
import { invoke } from './ipc'

/** The app-wide YouTube help switch (Settings page, plan header). Shown on until it has loaded. */
export function useYoutubeHelp() {
  const [value, setValue] = useState<boolean | null>(null)
  useEffect(() => {
    let isCurrent = true
    void invoke('settings:get').then((s) => isCurrent && setValue(s.platforms.youtube.enabled))
    return () => {
      isCurrent = false
    }
  }, [])
  const set = useCallback(async (enabled: boolean) => {
    const s = await invoke('settings:setPlatform', { platform: 'youtube', enabled })
    setValue(s.platforms.youtube.enabled)
  }, [])
  return { isOn: value ?? true, isReady: value !== null, set }
}
