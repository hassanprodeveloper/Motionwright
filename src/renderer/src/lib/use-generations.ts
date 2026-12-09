import { useCallback, useEffect, useState } from 'react'
import type { DestinationId, Generation, Kind } from '@shared/generation'
import { invoke } from './ipc'

export function useGenerations() {
  const [generations, setGenerations] = useState<Generation[]>([])
  useEffect(() => {
    void invoke('generations:list').then(setGenerations)
  }, [])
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
    [],
  )
  return { generations, create }
}
