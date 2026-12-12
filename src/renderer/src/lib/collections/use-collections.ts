import { useCallback } from 'react'
import type { CollectionSummary, ItemsChoice } from '@shared/assets/collections'
import type { IpcEvent } from '@shared/ipc/contract'
import { invoke } from '../ipc'
import { useLiveLoad } from '../use-live-load'

/** Counts and covers change when outputs join, leave or go to the trash. */
const EVENTS: readonly IpcEvent[] = ['outputs:changed']

/** Collections with create, rename, delete and add-to, each followed by a reload. */
export function useCollections() {
  const load = useCallback(() => invoke('collections:list'), [])
  const list = useLiveLoad<CollectionSummary[]>(load, [], EVENTS)
  const { reload } = list
  const create = useCallback(
    async (name: string) => {
      await invoke('collections:create', { name })
      await reload()
    },
    [reload],
  )
  const rename = useCallback(
    async (id: string, name: string) => {
      await invoke('collections:rename', { id, name })
      await reload()
    },
    [reload],
  )
  const remove = useCallback(
    async (id: string, items: ItemsChoice) => {
      await invoke('collections:delete', { id, items })
      await reload()
    },
    [reload],
  )
  return { ...list, collections: list.data, create, rename, remove }
}
