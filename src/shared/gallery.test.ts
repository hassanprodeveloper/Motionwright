import { describe, expect, it } from 'vitest'
import { ipcContract } from './ipc/contract'
import { GalleryItem, RenameInput } from './gallery'

const item = {
  id: '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10',
  title: 'Teaser',
  kind: 'video',
  destination: 'youtube-short',
  createdAt: '2026-01-01T00:00:00.000Z',
  currentVersionId: 'v2',
  stage: 'draft',
  versionCount: 2,
  thumbnail: 'versions/v2/thumb.jpg',
  dependents: [],
}

describe('GalleryItem', () => {
  it('accepts an item with a version and a thumbnail', () => {
    expect(GalleryItem.parse(item)).toEqual(item)
  })

  it('accepts a generation with no video yet and no thumbnail', () => {
    const none = { ...item, currentVersionId: null, stage: null, versionCount: 0 }
    expect(GalleryItem.safeParse({ ...none, thumbnail: undefined }).success).toBe(true)
  })

  it('rejects a bad version id', () => {
    expect(GalleryItem.safeParse({ ...item, currentVersionId: 'x' }).success).toBe(false)
  })
})

describe('gallery channels', () => {
  it('declares the five channels', () => {
    for (const c of [
      'gallery:list',
      'gallery:rename',
      'gallery:export',
      'gallery:delete',
      'gallery:restore',
    ])
      expect(Object.keys(ipcContract)).toContain(c)
  })

  it('trims titles and limits them to 1-80 characters', () => {
    expect(RenameInput.parse({ id: item.id, title: '  Hi  ' }).title).toBe('Hi')
    expect(RenameInput.safeParse({ id: item.id, title: '   ' }).success).toBe(false)
    expect(RenameInput.safeParse({ id: item.id, title: 'x'.repeat(81) }).success).toBe(false)
    expect(RenameInput.safeParse({ id: item.id, title: 'x'.repeat(80) }).success).toBe(true)
  })

  it('accepts only a well-formed trash id on restore', () => {
    const input = ipcContract['gallery:restore'].input
    expect(input.safeParse({ trashId: `${item.id}-2026-01-01T00-00-00-000Z` }).success).toBe(true)
    expect(input.safeParse({ trashId: '../etc' }).success).toBe(false)
  })

  it('exports an optional version', () => {
    const input = ipcContract['gallery:export'].input
    expect(input.safeParse({ id: item.id }).success).toBe(true)
    expect(input.safeParse({ id: item.id, versionId: 'v1' }).success).toBe(true)
    expect(input.safeParse({ id: item.id, versionId: 'nope' }).success).toBe(false)
  })
})
