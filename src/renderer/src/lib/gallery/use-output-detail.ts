import { useCallback } from 'react'
import type { OutputDetail } from '@shared/assets/gallery'
import type { IpcEvent } from '@shared/ipc/contract'
import type { OutputRef } from '@shared/outputs'
import { invoke } from '../ipc'
import { useLiveLoad } from '../use-live-load'

const EVENTS: readonly IpcEvent[] = ['outputs:changed']

/**
 * One output with its versions (`outputs:get`), kept current while open; `undefined` while loading,
 * `null` when it is gone. `rollback` makes an older version current (newer ones go to the trash).
 */
export function useOutputDetail(ref: OutputRef) {
  const { sessionId, outputId } = ref
  const load = useCallback(
    (): Promise<OutputDetail | null> => invoke('outputs:get', { sessionId, outputId }),
    [sessionId, outputId],
  )
  const d = useLiveLoad<OutputDetail | null | undefined>(load, undefined, EVENTS)
  const { reload } = d
  const rollback = useCallback(
    async (to: string) => {
      await invoke('outputs:rollback', { sessionId, outputId, to })
      await reload()
    },
    [sessionId, outputId, reload],
  )
  return { ...d, detail: d.data, rollback }
}
