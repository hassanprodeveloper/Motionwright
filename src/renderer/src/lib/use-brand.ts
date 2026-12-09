import { useCallback, useEffect, useState } from 'react'
import type { BrandAssetRole, BrandKit, BrandKitInput } from '@shared/brand'
import { invoke } from './ipc'

type StyleOption = { id: string; name: string }

/** Brand kits and their actions. Every action keeps the list in sync with main. */
export function useBrand() {
  const [kits, setKits] = useState<BrandKit[]>([])
  const [styles, setStyles] = useState<StyleOption[]>([])
  const [isLoaded, setLoaded] = useState(false)

  const reload = useCallback(async () => {
    setKits(await invoke('brand:list'))
    setLoaded(true)
  }, [])
  useEffect(() => {
    let isCurrent = true
    void Promise.all([invoke('brand:list'), invoke('brand:styles')]).then(([list, packs]) => {
      if (!isCurrent) return
      setKits(list)
      setStyles(packs)
      setLoaded(true)
    })
    return () => {
      isCurrent = false
    }
  }, [])

  const create = useCallback(
    async (input: BrandKitInput) => {
      const kit = await invoke('brand:create', input)
      await reload()
      return kit
    },
    [reload],
  )
  const update = useCallback(
    async (id: string, input: BrandKitInput) => {
      const kit = await invoke('brand:update', { ...input, id })
      await reload()
      return kit
    },
    [reload],
  )
  const duplicate = useCallback(
    async (id: string) => {
      await invoke('brand:duplicate', { id })
      await reload()
    },
    [reload],
  )
  const remove = useCallback(
    async (id: string) => {
      await invoke('brand:delete', { id })
      await reload()
    },
    [reload],
  )
  const usage = useCallback(async (id: string) => (await invoke('brand:usage', { id })).titles, [])
  const importAsset = useCallback(
    async (id: string, role: BrandAssetRole) => {
      const kit = await invoke('brand:importAsset', { id, role })
      if (kit) await reload()
      return kit
    },
    [reload],
  )
  const clearAsset = useCallback(
    async (id: string, role: BrandAssetRole) => {
      const kit = await invoke('brand:clearAsset', { id, role })
      await reload()
      return kit
    },
    [reload],
  )
  const assetUrl = useCallback(
    (id: string, role: BrandAssetRole) => invoke('brand:assetUrl', { id, role }),
    [],
  )
  return {
    kits,
    styles,
    isLoaded,
    reload,
    create,
    update,
    duplicate,
    remove,
    usage,
    importAsset,
    clearAsset,
    assetUrl,
  }
}

export type BrandApi = ReturnType<typeof useBrand>
