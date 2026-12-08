import { useCallback, useEffect, useState } from 'react'
import type { GalleryItem } from '@shared/gallery'
import { invoke } from './ipc'

/** The Gallery list and its actions. Every action keeps the list in sync with main. */
export function useGallery() {
  const [items, setItems] = useState<GalleryItem[]>([])
  const [isLoaded, setLoaded] = useState(false)
  const reload = useCallback(async () => {
    setItems(await invoke('gallery:list', {}))
    setLoaded(true)
  }, [])
  useEffect(() => {
    let isCurrent = true
    void invoke('gallery:list', {}).then((list) => {
      if (!isCurrent) return
      setItems(list)
      setLoaded(true)
    })
    return () => {
      isCurrent = false
    }
  }, [])

  const rename = useCallback(async (id: string, title: string) => {
    const updated = await invoke('gallery:rename', { id, title })
    setItems((list) => list.map((i) => (i.id === id ? updated : i)))
  }, [])
  const remove = useCallback(async (id: string) => {
    const { trashId } = await invoke('gallery:delete', { id })
    setItems((list) => list.filter((i) => i.id !== id))
    return trashId
  }, [])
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
  return { items, isLoaded, reload, rename, remove, restore, exportVideo }
}
