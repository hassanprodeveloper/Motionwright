import { useCallback, useEffect, useState } from 'react'
import type { CollectionInput, CollectionSummary, ItemsChoice } from '@shared/collection'
import { invoke } from './ipc'

/** The collections list and its actions. Every action keeps the list in sync with main. */
export function useCollections() {
  const [collections, setCollections] = useState<CollectionSummary[]>([])
  const [isLoaded, setLoaded] = useState(false)

  const reload = useCallback(async () => {
    setCollections(await invoke('collections:list'))
    setLoaded(true)
  }, [])
  useEffect(() => {
    let isCurrent = true
    void invoke('collections:list').then((list) => {
      if (!isCurrent) return
      setCollections(list)
      setLoaded(true)
    })
    return () => {
      isCurrent = false
    }
  }, [])

  const create = useCallback(
    async (input: CollectionInput) => {
      const c = await invoke('collections:create', input)
      await reload()
      return c
    },
    [reload],
  )
  const update = useCallback(
    async (id: string, input: CollectionInput) => {
      const c = await invoke('collections:update', { ...input, id })
      await reload()
      return c
    },
    [reload],
  )
  const remove = useCallback(
    async (id: string, items: ItemsChoice) => {
      const trash = await invoke('collections:delete', { id, items })
      await reload()
      return trash
    },
    [reload],
  )
  const restore = useCallback(
    async (trash: Awaited<ReturnType<typeof remove>>) => {
      try {
        await invoke('collections:restore', trash)
      } finally {
        await reload()
      }
    },
    [reload],
  )
  const move = useCallback(
    async (generationId: string, collectionId: string | null) => {
      await invoke('collections:move', { generationId, collectionId })
      await reload()
    },
    [reload],
  )
  return { collections, isLoaded, reload, create, update, remove, restore, move }
}

export type CollectionsApi = ReturnType<typeof useCollections>
