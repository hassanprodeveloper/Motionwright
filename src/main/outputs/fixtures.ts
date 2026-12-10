import type { GalleryItem } from '@shared/assets/gallery'
import type { Output, OutputKind } from '@shared/outputs'
import { SID } from '../assets/test-kit'

/** A valid Output for pure tests. `versions` = how many, each with `files(n)`. */
export function outputOf(
  over: Partial<Output> & { kind?: OutputKind; n?: number; files?: (v: number) => string[] } = {},
): Output {
  const { n = 1, files = (v: number) => [`v${String(v)}/main.png`], ...rest } = over
  const versions = Array.from({ length: n }, (_, i) => ({
    id: `v${String(i + 1)}`,
    createdAt: `2026-12-11T10:0${String(i)}:00.000Z`,
    files: files(i + 1),
  }))
  return {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    sessionId: SID,
    kind: 'image',
    title: 'Launch thumbnail',
    createdAt: '2026-12-11T10:00:00.000Z',
    updatedAt: '2026-12-11T10:00:00.000Z',
    current: `v${String(n)}`,
    lastVersion: n,
    versions,
    collectionIds: [],
    ...rest,
  }
}

export function itemOf(over: Partial<GalleryItem> = {}): GalleryItem {
  return {
    sessionId: SID,
    outputId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    kind: 'image',
    title: 'Launch thumbnail',
    sessionTitle: 'Channel refresh',
    createdAt: '2026-12-11T10:00:00.000Z',
    updatedAt: '2026-12-11T10:00:00.000Z',
    current: 'v1',
    versionCount: 1,
    collectionIds: [],
    ...over,
  }
}
