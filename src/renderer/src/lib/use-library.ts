import { useCallback, useEffect, useState } from 'react'
import type { LibraryName, LibraryView } from '@shared/library'
import { invoke } from './ipc'

const empty: LibraryView = { entries: [], presets: [] }

/** One library and its actions. Every action keeps the list in sync with main. */
export function useLibrary(library: LibraryName) {
  const [view, setView] = useState<LibraryView>(empty)
  const [isLoaded, setLoaded] = useState(false)
  const reload = useCallback(async () => {
    setView(await invoke('library:list', { library }))
    setLoaded(true)
  }, [library])
  useEffect(() => {
    let isCurrent = true
    void invoke('library:list', { library }).then((v) => {
      if (!isCurrent) return
      setView(v)
      setLoaded(true)
    })
    return () => {
      isCurrent = false
    }
  }, [library])

  const importFile = useCallback(async () => {
    const entry = await invoke('library:import', { library })
    if (entry) await reload()
    return entry
  }, [library, reload])
  const rename = useCallback(
    async (id: string, name: string) => {
      await invoke('library:rename', { library, id, name })
      await reload()
    },
    [library, reload],
  )
  const usage = useCallback(
    async (id: string) => (await invoke('library:usage', { library, id })).count,
    [library],
  )
  const remove = useCallback(
    async (id: string) => {
      await invoke('library:delete', { library, id })
      await reload()
    },
    [library, reload],
  )
  const previewUrl = useCallback(
    (id: string) => invoke('library:previewUrl', { library, id }),
    [library],
  )
  return { ...view, isLoaded, importFile, rename, usage, remove, previewUrl }
}
