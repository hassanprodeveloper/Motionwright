import { useEffect, useState } from 'react'
import type { Element } from '@shared/elements'
import { invoke, onEvent } from '../ipc'

/** Library elements for @-mentions (`elements:list`, refreshed on `elements:changed`); [] until W7 answers. */
export function useElements(): readonly Element[] {
  const [elements, setElements] = useState<readonly Element[]>([])
  useEffect(() => {
    const load = (): void =>
      void invoke('elements:list', {}).then(setElements, () => setElements([]))
    load()
    return onEvent('elements:changed', load)
  }, [])
  return elements
}
