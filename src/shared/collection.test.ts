import { describe, expect, it } from 'vitest'
import { Collection, CollectionInput, CollectionSummary } from './collection'
import { Generation } from './generation'
import { collectionsContract } from './ipc/contract-collections'
import { ipcContract } from './ipc/contract'

const id = '3f2b8c1e-4d5a-4e6f-8a7b-9c0d1e2f3a4b'
const input = {
  name: 'Shorts',
  destination: 'youtube-short',
  brandKitId: null,
  designBrief: null,
}

describe('Collection schemas', () => {
  it('accepts a valid input and trims the name', () => {
    expect(CollectionInput.parse({ ...input, name: '  Shorts ' }).name).toBe('Shorts')
  })
  it('refuses an empty or over-long name, an unknown destination and a huge brief', () => {
    for (const bad of [
      { name: ' ' },
      { name: 'x'.repeat(61) },
      { destination: 'nope' },
      { designBrief: 'x'.repeat(12_001) },
    ])
      expect(CollectionInput.safeParse({ ...input, ...bad }).success).toBe(false)
  })
  it('stores id and times on top of the input', () => {
    const c = { ...input, id, createdAt: 'a', updatedAt: 'b' }
    expect(Collection.parse(c)).toEqual(c)
  })
  it('limits a summary to four covers', () => {
    const base = {
      ...input,
      id,
      createdAt: 'a',
      updatedAt: 'b',
      itemCount: 5,
      brandKitName: null,
      destinationLabel: 'YouTube Short',
    }
    const cover = { generationId: id, path: 'versions/v1/thumb.jpg' }
    const four = Array.from({ length: 4 }, () => cover)
    expect(CollectionSummary.safeParse({ ...base, coverThumbnails: four }).success).toBe(true)
    expect(
      CollectionSummary.safeParse({ ...base, coverThumbnails: [...four, cover] }).success,
    ).toBe(false)
  })
})

describe('Generation.collectionId', () => {
  const old = { id, title: 'T', kind: 'video', destination: 'youtube-video', createdAt: 'x' }
  it('parses old records without the field', () => {
    expect(Generation.parse(old).collectionId).toBeUndefined()
  })
  it('keeps the field when present', () => {
    expect(Generation.parse({ ...old, collectionId: id }).collectionId).toBe(id)
  })
})

describe('collections channels', () => {
  it('declares the seven channels and the create field', () => {
    const names = Object.keys(collectionsContract)
    expect(names.sort()).toEqual(
      ['create', 'delete', 'get', 'list', 'move', 'restore', 'update'].map(
        (a) => `collections:${a}`,
      ),
    )
    const create = ipcContract['generations:create'].input
    expect(
      create.safeParse({ kind: 'video', destination: 'youtube-video', collectionId: id }).success,
    ).toBe(true)
  })
  it('delete needs an items choice', () => {
    const del = collectionsContract['collections:delete'].input
    expect(del.safeParse({ id }).success).toBe(false)
    expect(del.safeParse({ id, items: 'keep' }).success).toBe(true)
  })
})
