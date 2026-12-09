import { useCallback } from 'react'
import type { GalleryItem } from '@shared/gallery'
import { invoke } from './ipc'
import { useLoad } from './use-load'

const loadList = () => invoke('gallery:list', {})

/** The Gallery list and its actions. Every action keeps the list in sync with main. */
export function useGallery() {
  const {
    data: items,
    setData: setItems,
    isLoaded,
    error,
    reload,
    retry,
  } = useLoad<GalleryItem[]>(loadList, [])

  const rename = useCallback(
    async (id: string, title: string) => {
      const updated = await invoke('gallery:rename', { id, title })
      setItems((list) => list.map((i) => (i.id === id ? updated : i)))
    },
    [setItems],
  )
  const remove = useCallback(
    async (id: string) => {
      const { trashId } = await invoke('gallery:delete', { id })
      setItems((list) => list.filter((i) => i.id !== id))
      return trashId
    },
    [setItems],
  )
  const restore = useCallback(
    async (trashId: string) => {
      await invoke('gallery:restore', { trashId })
      await reload()
    },
    [reload],
  )
  const exportVideo = useCallback(
    async (id: string, versionId?: string) =>
      (await invoke('gallery:export', { id, versionId })).saved,
    [],
  )
  return { items, isLoaded, error, retry, reload, rename, remove, restore, exportVideo }
}
