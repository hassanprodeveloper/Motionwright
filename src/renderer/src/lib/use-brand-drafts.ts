import { useCallback, useEffect, useState } from 'react'
import type { BrandSessionListItem } from '@shared/brand-session'
import { invoke } from './ipc'

/** The brand kit sessions in progress, and the one currently open (spec 012). Only the Brands page opens one. */
export function useBrandDrafts(onSaved: () => void | Promise<void>) {
  const [drafts, setDrafts] = useState<BrandSessionListItem[]>([])
  const [openId, setOpenId] = useState<string | null>(null)
  const [error, setError] = useState<string | undefined>()

  const reload = useCallback(async () => setDrafts(await invoke('brandsession:list')), [])
  useEffect(() => {
    let isCurrent = true
    void invoke('brandsession:list').then((list) => {
      if (isCurrent) setDrafts(list)
    })
    return () => {
      isCurrent = false
    }
  }, [])

  return {
    drafts,
    openId,
    error,
    open: setOpenId,
    start: async (kitId: string | null) => {
      setError(undefined)
      try {
        const { id } = await invoke('brandsession:create', { kitId })
        setOpenId(id)
      } catch (e) {
        setError(
          e instanceof Error
            ? e.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '')
            : 'Could not start.',
        )
      }
    },
    discard: async (id: string) => {
      await invoke('brandsession:discard', { id })
      await reload()
    },
    /** Leaves the session page; a saved draft is gone, an unsaved one stays in the list. */
    close: async () => {
      setOpenId(null)
      await reload()
      await onSaved()
    },
  }
}
