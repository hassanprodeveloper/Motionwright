import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import type { GalleryItem } from '@shared/gallery'
import type { Generation } from '@shared/generation'
import { mediaOf } from '@shared/still'
import type { Version } from '@shared/version'
import type { GenerationStore } from '../generations/store'
import type { VersionStore } from '../versions/store'
import type { Thumbnailer } from './thumbnail'

export type GalleryIndex = {
  /** One item per generation, newest first. Makes missing thumbnails one at a time. */
  list: () => Promise<GalleryItem[]>
  get: (id: string) => Promise<GalleryItem | undefined>
}

type Deps = {
  generations: GenerationStore
  versions: VersionStore
  thumbnailer: Thumbnailer
  /** Things that depend on a generation (brand kits, collections). Nothing does yet. */
  dependentsOf: (id: string) => Promise<string[]>
  /** The name of a collection, or undefined when it no longer exists (spec 015). */
  collectionNameOf?: (collectionId: string) => Promise<string | undefined>
}

const mtime = (file: string): Promise<number | undefined> =>
  stat(file).then(
    (s) => s.mtimeMs,
    () => undefined,
  )

/** The Gallery list is derived from the folders on request; there is no stored index (spec 006). */
export function createGalleryIndex({
  generations,
  versions,
  thumbnailer,
  dependentsOf,
  collectionNameOf,
}: Deps): GalleryIndex {
  /** The thumbnail path of a version, made now when it is missing or older than the video. */
  async function thumbnailOf(g: Generation, v: Version): Promise<string | undefined> {
    if (mediaOf(v) !== 'video') return v.draftFile // a still's first PNG is its own thumbnail
    const relative = `versions/${v.id}/thumb.jpg`
    const folder = generations.folder(g.id)
    const video = join(folder, v.outputFile ?? v.draftFile)
    const out = join(folder, relative)
    const [videoTime, thumbTime] = await Promise.all([mtime(video), mtime(out)])
    if (videoTime === undefined) return undefined
    if (thumbTime !== undefined && thumbTime >= videoTime) return relative
    return (await thumbnailer.make(video, out)) ? relative : undefined
  }

  async function itemOf(g: Generation): Promise<GalleryItem> {
    const all = await versions.list(g.id)
    const current = all[0]
    const thumbnail = current ? await thumbnailOf(g, current) : undefined
    const collectionName = g.collectionId ? await collectionNameOf?.(g.collectionId) : undefined
    return {
      id: g.id,
      title: g.title,
      kind: g.kind,
      destination: g.destination,
      createdAt: g.createdAt,
      currentVersionId: current?.id ?? null,
      stage: current?.stage ?? null,
      versionCount: all.length,
      ...(thumbnail ? { thumbnail } : {}),
      dependents: await dependentsOf(g.id),
      ...(g.collectionId && collectionName ? { collectionId: g.collectionId, collectionName } : {}),
    }
  }

  return {
    list: async () => {
      const items: GalleryItem[] = []
      for (const g of await generations.list()) items.push(await itemOf(g))
      return items
    },
    get: async (id) => {
      const g = await generations.get(id)
      return g ? itemOf(g) : undefined
    },
  }
}
