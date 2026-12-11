import { useCallback } from 'react'
import type { Memory, MemoryDraft } from '@shared/memory'
import { invoke } from '../ipc'
import { useLoad } from '../use-load'

const EMPTY = { memories: [] as Memory[], problems: [] as { file: string; reason: string }[] }

/** The Memory page's data: `memory:list`, then edit, delete and delete-all, each followed by a reload. */
export function useMemory() {
  const load = useCallback(() => invoke('memory:list'), [])
  const list = useLoad(load, EMPTY)
  const { reload } = list
  const edit = useCallback(
    async (draft: MemoryDraft & { id: string }) => {
      await invoke('memory:update', draft)
      await reload()
    },
    [reload],
  )
  const remove = useCallback(
    async (id: string) => {
      await invoke('memory:delete', { id })
      await reload()
    },
    [reload],
  )
  const clear = useCallback(async () => {
    await invoke('memory:clear')
    await reload()
  }, [reload])
  return {
    ...list,
    memories: list.data.memories,
    problems: list.data.problems,
    edit,
    remove,
    clear,
  }
}
