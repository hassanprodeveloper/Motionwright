import { useEffect, useState } from 'react'
import type { ClearHistoryInput, ExportProgress, StorageUsage, TrashItem } from '@shared/storage'
import { invoke, onEvent } from './ipc'
import { useLoad } from './use-load'

/** The trash list sweeps expired items first, so the usage that follows already reflects it. */
const load = async (): Promise<{ trash: TrashItem[]; usage: StorageUsage | null }> => {
  const trash = await invoke('storage:trashList', {})
  return { trash, usage: await invoke('storage:usage', { fresh: true }) }
}

/** State and actions of the Storage page. Every action reloads the numbers afterwards. */
export function useStorage() {
  const { data, error, reload, retry } = useLoad(load, { trash: [], usage: null })
  const { usage, trash } = data
  const [progress, setProgress] = useState<ExportProgress | null>(null)

  useEffect(() => onEvent('storage:exportProgress', setProgress), [])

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
    error,
    retry,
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
