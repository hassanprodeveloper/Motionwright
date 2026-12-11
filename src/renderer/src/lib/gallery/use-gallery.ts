import { useCallback } from 'react'
import type { CollectionSummary } from '@shared/assets/collections'
import type { GalleryFilter, GalleryItem } from '@shared/assets/gallery'
import type { IpcEvent } from '@shared/ipc/contract'
import type { OutputRef } from '@shared/outputs'
import { invoke } from '../ipc'
import { useLiveLoad } from '../use-live-load'

type Data = { items: GalleryItem[]; collections: CollectionSummary[] }
const EMPTY: Data = { items: [], collections: [] }
/** New versions, renames, deletes and chat titles all change the cards. */
const EVENTS: readonly IpcEvent[] = ['outputs:changed', 'sessions:changed']

/**
 * The Gallery's data for one filter: `outputs:list` and the collections (for the filter and "Add to
 * collection"), with rename, export, delete (returns the trash id for Undo), restore and collect.
 */
export function useGallery(filter: GalleryFilter) {
  const load = useCallback(async (): Promise<Data> => {
    const [items, collections] = await Promise.all([
      invoke('outputs:list', filter),
      invoke('collections:list'),
    ])
    return { items, collections }
  }, [filter])
  const list = useLiveLoad(load, EMPTY, EVENTS)
  const { reload } = list
  const after =
    <A extends unknown[], R>(work: (...args: A) => Promise<R>) =>
    async (...args: A): Promise<R> => {
      const result = await work(...args)
      await reload()
      return result
    }
  return {
    ...list,
    ...list.data,
    rename: after((ref: OutputRef, title: string) => invoke('outputs:rename', { ...ref, title })),
    exportOne: (ref: OutputRef, versionId?: string) =>
      invoke('outputs:export', { ...ref, versionId }),
    remove: after(async (ref: OutputRef) => (await invoke('outputs:delete', ref)).trashId),
    restore: after((trashId: string) => invoke('outputs:restore', { trashId })),
    collect: after((ref: OutputRef, id: string) =>
      invoke('collections:addOutputs', { id, outputs: [ref] }),
    ),
  }
}
