import { useCallback } from 'react'
import type { DestinationId, Generation, Kind } from '@shared/generation'
import { invoke } from './ipc'
import { useLoad } from './use-load'

const loadList = () => invoke('generations:list')

export function useGenerations() {
  const {
    data: generations,
    setData: setGenerations,
    isLoaded,
    error,
    retry,
  } = useLoad<Generation[]>(loadList, [])
  const create = useCallback(
    async (
      kind: Kind,
      destination: DestinationId,
      title?: string,
      designBrief?: string,
      collectionId?: string,
    ) => {
      const g = await invoke('generations:create', {
        kind,
        destination,
        title,
        designBrief,
        collectionId,
      })
      setGenerations((list) => [g, ...list])
      return g
    },
    [setGenerations],
  )
  return { generations, isLoaded, error, retry, create }
}
