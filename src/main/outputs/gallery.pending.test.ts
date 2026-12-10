import { describe, expect, it } from 'vitest'
import { GalleryItem } from '@shared/assets/gallery'
import { filterItems, newestFirst, previewFile, toGalleryItem } from './gallery'
import { itemOf, outputOf } from './fixtures'

const C1 = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'

describe('AC-7 gallery cards across sessions', () => {
  it('a card carries the session title, version count and current version', () => {
    const item = toGalleryItem(outputOf({ n: 3 }), 'Channel refresh', 'app-media://output/x')
    expect(GalleryItem.parse(item)).toMatchObject({
      sessionTitle: 'Channel refresh',
      versionCount: 3,
      current: 'v3',
      thumbnailUrl: 'app-media://output/x',
    })
  })

  it('a missing session shows as "Untitled chat"', () => {
    expect(toGalleryItem(outputOf(), undefined, undefined).sessionTitle).toBe('Untitled chat')
  })

  it('previews: image main file, first png of a pdf, thumb.jpg of a video, none for audio', () => {
    expect(previewFile(outputOf({ n: 2 }))).toBe('v2/main.png')
    expect(previewFile(outputOf({ kind: 'pdf', files: () => ['v1/doc.pdf', 'v1/p1.png'] }))).toBe(
      'v1/p1.png',
    )
    expect(previewFile(outputOf({ kind: 'video', files: () => ['v1/final.mp4'] }))).toBe(
      'v1/thumb.jpg',
    )
    expect(previewFile(outputOf({ kind: 'audio', files: () => ['v1/voice.wav'] }))).toBeUndefined()
    expect(
      previewFile(outputOf({ kind: 'brand-kit', files: () => ['v1/kit.json', 'v1/logo.svg'] })),
    ).toBeUndefined()
  })

  it('newest updatedAt first', () => {
    const old = itemOf({
      outputId: 'a1aaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      updatedAt: '2026-12-01T00:00:00.000Z',
    })
    const recent = itemOf({
      outputId: 'b1aaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      updatedAt: '2026-12-10T00:00:00.000Z',
    })
    expect(newestFirst([old, recent]).map((i) => i.outputId)).toEqual([
      recent.outputId,
      old.outputId,
    ])
  })
})

describe('AC-8 gallery filter by kind, collection, session and search', () => {
  const items = [
    itemOf({
      outputId: 'a1aaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      kind: 'video',
      title: 'Launch video',
    }),
    itemOf({
      outputId: 'b1aaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      kind: 'logo',
      title: 'Mark',
      collectionIds: [C1],
    }),
    itemOf({
      outputId: 'c1aaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      title: 'Poster',
      sessionTitle: 'Summer LAUNCH',
    }),
  ]
  const ids = (f: Parameters<typeof filterItems>[1]) => filterItems(items, f).map((i) => i.title)

  it('an empty filter keeps everything', () => expect(ids({})).toHaveLength(3))
  it('by kind', () => expect(ids({ kind: 'logo' })).toEqual(['Mark']))
  it('by collection', () => expect(ids({ collectionId: C1 })).toEqual(['Mark']))
  it('search matches title or session title, case-insensitive', () =>
    expect(ids({ search: 'launch' })).toEqual(['Launch video', 'Poster']))
  it('fields combine', () =>
    expect(ids({ search: 'launch', kind: 'video' })).toEqual(['Launch video']))
})
