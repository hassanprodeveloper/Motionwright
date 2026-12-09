import { describe, expect, it } from 'vitest'
import type { CollectionSummary } from '@shared/collection'
import type { GalleryItem } from '@shared/gallery'
import {
  collectionProblem,
  collectionsFor,
  deleteCollectionPrompt,
  destinationLock,
  filterByCollection,
  itemCountLabel,
  moveChoices,
  collectionFilterOptions,
} from './collection-view'

const id = (n: number): string => `3f2b8c1e-4d5a-4e6f-8a7b-9c0d1e2f3a4${String(n)}`
const summary = (n: number, destination = 'youtube-short'): CollectionSummary => ({
  id: id(n),
  name: `C${String(n)}`,
  destination: destination as CollectionSummary['destination'],
  brandKitId: null,
  designBrief: null,
  createdAt: 'a',
  updatedAt: 'a',
  itemCount: 0,
  coverThumbnails: [],
  brandKitName: null,
  destinationLabel: 'x',
})
const item = (n: number, collectionId?: string, destination = 'youtube-short'): GalleryItem =>
  ({
    id: id(n),
    title: `I${String(n)}`,
    kind: 'video',
    destination,
    createdAt: 'a',
    currentVersionId: null,
    stage: null,
    versionCount: 0,
    dependents: [],
    ...(collectionId ? { collectionId, collectionName: 'Name' } : {}),
  }) as GalleryItem

describe('collectionProblem', () => {
  const ok = { name: 'Shorts', destination: 'youtube-short', designBriefProblem: undefined }
  it('accepts a valid form', () => expect(collectionProblem(ok)).toBeUndefined())
  it('asks for a name, a destination and a good brief, in that order', () => {
    expect(collectionProblem({ ...ok, name: ' ' })).toMatch(/name/i)
    expect(collectionProblem({ ...ok, name: 'x'.repeat(61) })).toMatch(/60/)
    expect(collectionProblem({ ...ok, destination: null })).toMatch(/destination/i)
    expect(collectionProblem({ ...ok, designBriefProblem: 'Colors: bad.' })).toBe('Colors: bad.')
  })
})

describe('destinationLock', () => {
  it('is open without items and locked with a reason once there are some', () => {
    expect(destinationLock(0)).toEqual({ isLocked: false, reason: undefined })
    const lock = destinationLock(2)
    expect(lock.isLocked).toBe(true)
    expect(lock.reason).toMatch(/destination.*items/i)
  })
})

describe('moving', () => {
  const all = [summary(1), summary(2, 'youtube-video'), summary(3)]
  it('offers only collections with the same destination, not the current one', () => {
    expect(collectionsFor(all, 'youtube-short').map((c) => c.id)).toEqual([id(1), id(3)])
    expect(moveChoices(all, item(9, id(1))).collections.map((c) => c.id)).toEqual([id(3)])
  })
  it('says why when none match, and offers "No collection" only for a member', () => {
    const none = moveChoices([summary(2, 'youtube-video')], item(9))
    expect(none.collections).toEqual([])
    expect(none.reason).toMatch(/same destination/i)
    expect(none.canRemove).toBe(false)
    expect(moveChoices(all, item(9, id(1))).canRemove).toBe(true)
    expect(moveChoices(all, item(9, id(1))).reason).toBeUndefined()
  })
})

describe('gallery filter', () => {
  const items = [item(1, id(1)), item(2), item(3, id(1)), item(4, id(2))]
  it('filters by collection, by one-offs, or shows all', () => {
    expect(filterByCollection(items, 'all')).toHaveLength(4)
    expect(filterByCollection(items, id(1)).map((i) => i.id)).toEqual([id(1), id(3)])
    expect(filterByCollection(items, 'none').map((i) => i.id)).toEqual([id(2)])
  })
  it('lists each collection that has items once', () => {
    expect(collectionFilterOptions(items).map((o) => o.id)).toEqual([id(1), id(2)])
  })
})

describe('labels and the delete prompt', () => {
  it('counts items', () => {
    expect(itemCountLabel(0)).toBe('No items')
    expect(itemCountLabel(1)).toBe('1 item')
    expect(itemCountLabel(12)).toBe('12 items')
  })
  it('states the count, defaults to keeping and explains undo', () => {
    const p = deleteCollectionPrompt('Shorts', 3)
    expect(p.title).toBe('Delete "Shorts"?')
    expect(p.body).toMatch(/3 items/)
    expect(p.keep).toMatch(/one-offs/i)
    expect(p.trash).toMatch(/trash too/i)
    expect(deleteCollectionPrompt('S', 0).hasItems).toBe(false)
  })
})
