import { useCallback, useEffect, useState } from 'react'
import { NO_CHOICES } from './font-picker'
import type { FontChoices } from './font-picker'
import { invoke } from './ipc'

/** The picker's lists: installed families, the catalogue and the library's font files. `refresh` reads the system again. */
export function useFontChoices(version: unknown) {
  const [choices, setChoices] = useState<FontChoices>(NO_CHOICES)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const load = useCallback(
    (refresh: boolean) => invoke('fonts:list', { refresh }).then(setChoices, () => undefined),
    [],
  )
  // `version` changes when the kit changes (a file was added), so "Your fonts" stays current.
  useEffect(() => {
    void load(false)
  }, [load, version])
  const refresh = useCallback(async () => {
    setIsRefreshing(true)
    await load(true)
    setIsRefreshing(false)
  }, [load])
  return { choices, refresh, isRefreshing }
}
