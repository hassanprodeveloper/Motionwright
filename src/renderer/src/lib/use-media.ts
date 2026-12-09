import { useCallback, useState } from 'react'
import type { MediaEntry } from '@shared/media-library'
import { batchProblems } from './media-view'
import { invoke } from './ipc'
import { plainReason } from './library-view'
import { screenFiles } from './attach-view'
import { useLoad } from './use-load'

const none: MediaEntry[] = []

/** The Reference media library and its actions. Every action keeps the list in sync with main. */
export function useMedia() {
  const load = useCallback(() => invoke('library:mediaList'), [])
  const { data: entries, isLoaded, error, reload, retry } = useLoad<MediaEntry[]>(load, none)
  const [problems, setProblems] = useState<string[]>([])

  /** Adds from the dialog or from files: returns the entries main accepted; every refusal stays visible. */
  const finish = useCallback(
    async (added: MediaEntry[], extra: string[], rejected: string[]) => {
      setProblems([...extra, ...rejected])
      if (added.length > 0) await reload()
      return added
    },
    [reload],
  )
  const importFiles = useCallback(async () => {
    try {
      const batch = await invoke('library:mediaImport')
      return await finish(batch.added, [], batchProblems(batch))
    } catch (e) {
      setProblems([plainReason(e, 'Could not add the images.')])
      return []
    }
  }, [finish])
  const addFiles = useCallback(
    async (files: readonly File[]) => {
      const { accepted, problems: early } = screenFiles(files, 0)
      const added: MediaEntry[] = []
      const rejected: string[] = []
      try {
        for (const file of accepted) {
          const data = new Uint8Array(await file.arrayBuffer())
          const batch = await invoke('library:mediaAdd', { name: file.name, data })
          added.push(...batch.added)
          rejected.push(...batchProblems(batch))
        }
      } catch (e) {
        rejected.push(plainReason(e, 'Could not add the images.'))
      }
      return finish(added, early, rejected)
    },
    [finish],
  )
  const rename = useCallback(
    async (id: string, name: string) => {
      await invoke('library:mediaRename', { id, name })
      await reload()
    },
    [reload],
  )
  const usage = useCallback(
    async (id: string) => (await invoke('library:mediaUsage', { id })).count,
    [],
  )
  const remove = useCallback(
    async (id: string) => {
      await invoke('library:mediaDelete', { id })
      await reload()
    },
    [reload],
  )
  const removeMany = useCallback(
    async (ids: readonly string[]) => {
      try {
        for (const id of ids) await invoke('library:mediaDelete', { id })
      } finally {
        await reload()
      }
    },
    [reload],
  )
  return {
    removeMany,
    entries,
    isLoaded,
    error,
    retry,
    problems,
    dismissProblems: () => setProblems([]),
    importFiles,
    addFiles,
    rename,
    usage,
    remove,
  }
}
export type MediaLibraryData = ReturnType<typeof useMedia>
