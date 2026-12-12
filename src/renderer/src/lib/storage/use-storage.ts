import { useCallback, useEffect, useRef, useState } from 'react'
import type { ExportProgress, StorageUsage, TrashItem } from '@shared/assets/storage'
import type { IpcEvent } from '@shared/ipc/contract'
import { invoke, onEvent } from '../ipc'
import { useLiveLoad } from '../use-live-load'

type Data = { usage: StorageUsage | undefined; trash: TrashItem[] }
const EMPTY: Data = { usage: undefined, trash: [] }
/** Outputs, chats and elements moving in or out of the trash change both the usage and the trash. */
const EVENTS: readonly IpcEvent[] = ['outputs:changed', 'sessions:changed', 'elements:changed']

/**
 * The Storage page's data: usage (measured fresh when the page opens and on Refresh, cached otherwise)
 * and the trash, plus restore, empty (with a dry-run size first) and export with live progress.
 */
export function useStorage() {
  // Measure fresh on open and on Refresh; pushes in between may use main's 60 second cache.
  const fresh = useRef(true)
  const load = useCallback(async (): Promise<Data> => {
    const measureFresh = fresh.current
    fresh.current = false
    const [usage, trash] = await Promise.all([
      invoke('storage:usage', { fresh: measureFresh }),
      invoke('storage:trashList'),
    ])
    return { usage, trash }
  }, [])
  const list = useLiveLoad(load, EMPTY, EVENTS)
  const { reload } = list
  const [exportProgress, setExportProgress] = useState<ExportProgress>()
  useEffect(() => onEvent('storage:exportProgress', setExportProgress), [])

  const refresh = useCallback(async () => {
    fresh.current = true
    await reload()
  }, [reload])
  const restore = useCallback(
    async (trashId: string) => {
      await invoke('storage:trashRestore', { trashId })
      await reload()
    },
    [reload],
  )
  const measure = useCallback(
    async (trashId?: string) =>
      (await invoke('storage:trashEmpty', { trashId, dryRun: true })).bytes,
    [],
  )
  const empty = useCallback(
    async (trashId?: string) => {
      await invoke('storage:trashEmpty', { trashId })
      await reload()
    },
    [reload],
  )
  const exportAll = useCallback(async () => {
    setExportProgress(undefined)
    await invoke('storage:export')
  }, [])
  const cancelExport = useCallback(() => invoke('storage:exportCancel'), [])
  return {
    ...list,
    ...list.data,
    exportProgress,
    refresh,
    restore,
    measure,
    empty,
    exportAll,
    cancelExport,
  }
}
