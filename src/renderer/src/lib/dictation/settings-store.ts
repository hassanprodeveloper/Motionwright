import { useEffect, useSyncExternalStore } from 'react'
import { defaultDictationSettings, type DictationSettings } from '@shared/dictation/settings'
import { invoke } from '../ipc'

// The composer reads the same `settings.dictation` the Voice panel writes. Orca shares one zustand
// store; here the panel calls `notifyDictationSettingsChanged()` after saving, and the controller
// also re-reads on window focus and before each start.
const CHANGED_EVENT = 'mw:dictation-settings-changed'

let current: DictationSettings | null = null
const listeners = new Set<() => void>()

function publish(next: DictationSettings): void {
  current = next
  listeners.forEach((listener) => listener())
}

/** Reads the saved settings; the last known ones stand in when the read fails. */
export async function refreshDictationSettings(): Promise<DictationSettings> {
  try {
    publish((await invoke('settings:get')).dictation)
  } catch {
    // Keep the last known settings.
  }
  return current ?? defaultDictationSettings
}

export const getDictationSettings = (): DictationSettings => current ?? defaultDictationSettings

/** Tells every composer the Voice settings changed. */
export function notifyDictationSettingsChanged(): void {
  window.dispatchEvent(new Event(CHANGED_EVENT))
}

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Voice settings, kept fresh while mounted. */
export function useDictationSettings(): DictationSettings {
  useEffect(() => {
    void refreshDictationSettings()
    const refresh = (): void => void refreshDictationSettings()
    window.addEventListener('focus', refresh)
    window.addEventListener(CHANGED_EVENT, refresh)
    return () => {
      window.removeEventListener('focus', refresh)
      window.removeEventListener(CHANGED_EVENT, refresh)
    }
  }, [])
  return useSyncExternalStore(subscribe, getDictationSettings, getDictationSettings)
}
