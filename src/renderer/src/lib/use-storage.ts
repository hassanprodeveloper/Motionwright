import { useCallback, useEffect, useState } from 'react'
import type { ClearHistoryInput, ExportProgress, StorageUsage, TrashItem } from '@shared/storage'
import { invoke, onEvent } from './ipc'

/** The trash list sweeps expired items first, so the usage that follows already reflects it. */
const load = async (): Promise<[TrashItem[], StorageUsage]> => {
  const items = await invoke('storage:trashList', {})
  return [items, await invoke('storage:usage', { fresh: true })]
}

/** State and actions of the Storage page. Every action reloads the numbers afterwards. */
export function useStorage() {
  const [usage, setUsage] = useState<StorageUsage | null>(null)
  const [trash, setTrash] = useState<TrashItem[]>([])
  const [progress, setProgress] = useState<ExportProgress | null>(null)

  const reload = useCallback(async () => {
    const [items, used] = await load()
    setTrash(items)
    setUsage(used)
  }, [])

  useEffect(() => {
    void load().then(([items, used]) => {
      setTrash(items)
      setUsage(used)
    })
    return onEvent('storage:exportProgress', setProgress)
  }, [])

  const then = async <T>(work: Promise<T>): Promise<T> => {
    try {
      return await work
    } finally {
      await reload() // also after a failure: part of the work may have happened
    }
  }

  return {
    usage,
    trash,
    progress,
    reload,
    previewCaches: () => invoke('storage:clearCaches', { dryRun: true }),
    clearCaches: () => then(invoke('storage:clearCaches', { dryRun: false })),
    previewHistory: (ids: ClearHistoryInput['ids']) =>
      invoke('storage:clearHistory', { ids, dryRun: true }),
    clearHistory: (ids: ClearHistoryInput['ids']) =>
      then(invoke('storage:clearHistory', { ids, dryRun: false })),
    restore: (trashId: string) => then(invoke('storage:trashRestore', { trashId })),
    previewEmpty: (trashId?: string) => invoke('storage:trashEmpty', { trashId, dryRun: true }),
    empty: (trashId?: string) => then(invoke('storage:trashEmpty', { trashId })),
    exportAll: () => {
      setProgress(null)
      return then(invoke('storage:export', {}))
    },
    cancelExport: () => invoke('storage:exportCancel', {}),
  }
}
