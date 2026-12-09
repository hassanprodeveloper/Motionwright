import { useEffect, useMemo, useState } from 'react'
import type { Generation } from '@shared/generation'
import { contextParts } from './context-line'
import { invoke } from './ipc'

/** The line under the composer, from the generation, the brand kit of the newest version and the research switches. */
export function useContextParts(
  id: string,
  generation: Generation | null,
  isResearchOn: boolean,
  currentVersionId?: string,
): string[] {
  const [brandKitName, setBrandKitName] = useState<string | undefined>()
  useEffect(() => {
    let isCurrent = true
    const load = async () => {
      if (!currentVersionId) return undefined
      const detail = await invoke('versions:detail', { id, versionId: currentVersionId })
      const kitId = detail.settings.brandKitId
      if (!kitId) return undefined
      return (await invoke('brand:list')).find((k) => k.id === kitId)?.name
    }
    void load()
      .catch(() => undefined)
      .then((name) => isCurrent && setBrandKitName(name))
    return () => {
      isCurrent = false
    }
  }, [id, currentVersionId])
  return useMemo(
    () => contextParts({ generation, brandKitName, isResearchOn }),
    [generation, brandKitName, isResearchOn],
  )
}
