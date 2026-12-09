import { useCallback, useEffect, useState } from 'react'
import type { Version } from '@shared/version'
import { invoke } from './ipc'

/** The versions of one generation. `reloadKey` changes when the chat added or removed one. */
export function useVersions(id: string, reloadKey: string) {
  const [versions, setVersions] = useState<Version[]>([])
  useEffect(() => {
    let isCurrent = true
    void invoke('versions:list', { id }).then((v) => isCurrent && setVersions(v))
    return () => {
      isCurrent = false
    }
  }, [id, reloadKey])

  const rollback = useCallback(
    async (to: string) => setVersions(await invoke('versions:rollback', { id, to })),
    [id],
  )
  const detail = useCallback(
    (versionId: string) => invoke('versions:detail', { id, versionId }),
    [id],
  )
  return { versions, rollback, detail }
}
