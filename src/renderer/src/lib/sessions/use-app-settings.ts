import { useCallback, useEffect, useState } from 'react'
import type { AppSettings, AppSettingsPatch } from '@shared/ipc/harness/contract-app'
import { invoke } from '../ipc'

/** App settings for the General panel (AC-48): `settings:get`, then one `settings:update` key per change. */
export function useAppSettings() {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    invoke('settings:get').then(setSettings, (e: unknown) => setError(String(e)))
  }, [])

  const update = useCallback(async (patch: AppSettingsPatch) => {
    setIsSaving(true)
    setError(null)
    try {
      setSettings(await invoke('settings:update', patch))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setIsSaving(false)
    }
  }, [])

  return { settings, isSaving, error, update }
}
