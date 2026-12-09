import { useEffect, useState } from 'react'
import type { GalleryItem } from '@shared/gallery'
import type { Version, VersionDetail } from '@shared/version'
import { mediaOf } from '@shared/still'
import { mediaUrl } from './build-view'
import { detailFacts, generationBytes } from './detail-facts'
import type { Fact } from './detail-facts'
import { invoke } from './ipc'
import { playableFile } from './versions-view'

/** Length of a video in seconds, read from its metadata; undefined while unknown or on failure. */
function useVideoSeconds(url: string | undefined): number | undefined {
  const [found, setFound] = useState<{ url: string; seconds: number } | null>(null)
  useEffect(() => {
    if (!url) return
    const video = document.createElement('video')
    video.preload = 'metadata'
    const onMeta = (): void => {
      if (Number.isFinite(video.duration)) setFound({ url, seconds: video.duration })
    }
    video.addEventListener('loadedmetadata', onMeta)
    video.src = url
    return () => {
      video.removeEventListener('loadedmetadata', onMeta)
      video.removeAttribute('src')
      video.load()
    }
  }, [url])
  return found && found.url === url ? found.seconds : undefined
}

/** The rows of the detail rail for the shown version: size from Storage, kit name, video length. */
export function useDetailFacts(
  item: GalleryItem,
  selected: Version | undefined,
  loadDetail: (versionId: string) => Promise<VersionDetail>,
): Fact[] {
  const [bytes, setBytes] = useState<number | undefined>()
  const [kitName, setKitName] = useState<{ versionId: string; name?: string } | null>(null)
  const versionId = selected?.id
  const stamp = `${item.currentVersionId}${item.stage}`
  useEffect(() => {
    let isCurrent = true
    void invoke('storage:usage', {})
      .then((u) => isCurrent && setBytes(generationBytes(u, item.id)))
      .catch(() => undefined)
    return () => {
      isCurrent = false
    }
  }, [item.id, stamp])
  useEffect(() => {
    if (!versionId) return
    let isCurrent = true
    void (async () => {
      const kitId = (await loadDetail(versionId)).settings.brandKitId
      const name = kitId
        ? (await invoke('brand:list')).find((k) => k.id === kitId)?.name
        : undefined
      if (isCurrent) setKitName({ versionId, name })
    })().catch(() => undefined)
    return () => {
      isCurrent = false
    }
  }, [versionId, loadDetail])
  const isVideo = selected !== undefined && mediaOf(selected) === 'video'
  const seconds = useVideoSeconds(
    selected && isVideo ? mediaUrl(item.id, playableFile(selected)) : undefined,
  )
  const kit = kitName && kitName.versionId === versionId ? kitName.name : undefined
  return detailFacts(item, { kit, bytes, seconds, updated: selected?.createdAt })
}
