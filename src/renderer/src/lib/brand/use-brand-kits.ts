import { useCallback, useEffect, useState } from 'react'
import type { BrandKit, BrandKitSummary } from '@shared/brand-kit'
import type { ElementView } from '@shared/assets/library'
import { invoke } from '../ipc'
import { useLoad } from '../use-load'
import { errorMessage } from '../screen-state'
import { logoUrlOf, orderKits } from './brand-page-view'

const NONE: BrandKitSummary[] = []

/** The Brand kits page's data: `brand:list`, the open kit (`brand:get` + its logo), and delete to the trash. */
export function useBrandKits() {
  const load = useCallback(async () => orderKits(await invoke('brand:list')), [])
  const list = useLoad(load, NONE)
  const { reload } = list
  const [open, setOpen] = useState<{ kit: BrandKit; logoUrl: string | null } | null>(null)
  const [failure, setFailure] = useState<string | null>(null)

  useEffect(() => {
    // Kits change in chat while the page is open.
    const timer = setInterval(() => void reload(), 5000)
    return () => clearInterval(timer)
  }, [reload])

  const show = useCallback(async (id: string) => {
    setFailure(null)
    try {
      const kit = await invoke('brand:get', { id })
      if (!kit) return setFailure('That brand kit no longer exists.')
      const elements: ElementView[] = kit.logo ? await invoke('elements:list', {}) : []
      setOpen({ kit, logoUrl: logoUrlOf(kit, elements) })
    } catch (e) {
      setFailure(errorMessage(e))
    }
  }, [])

  const remove = useCallback(
    async (id: string) => {
      try {
        await invoke('brand:delete', { id })
        setOpen(null)
        await reload()
      } catch (e) {
        setFailure(errorMessage(e))
      }
    },
    [reload],
  )

  return { ...list, kits: list.data, open, failure, show, close: () => setOpen(null), remove }
}
