import { useCallback } from 'react'
import type { BrandAssetRole, BrandKit, BrandKitInput } from '@shared/brand'
import { invoke } from './ipc'
import { useLoad } from './use-load'

const loadAll = async () => ({
  kits: await invoke('brand:list'),
  styles: await invoke('brand:styles'),
})

type StyleOption = { id: string; name: string }

/** Brand kits and their actions. Every action keeps the list in sync with main. */
export function useBrand() {
  const { data, isLoaded, error, reload, retry } = useLoad<{
    kits: BrandKit[]
    styles: StyleOption[]
  }>(loadAll, { kits: [], styles: [] })
  const { kits, styles } = data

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
  const usage = useCallback(async (id: string) => invoke('brand:usage', { id }), [])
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
    error,
    retry,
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
