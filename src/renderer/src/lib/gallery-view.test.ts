import { describe, expect, it } from 'vitest'
import type { GalleryItem } from '@shared/gallery'
import type { Version } from '@shared/version'
import {
  deletePrompt,
  filterByKind,
  kindsWithItems,
  searchItems,
  sortItems,
  previewBanner,
  cardSubtitle,
  statusTag,
  thumbnailUrl,
  titleProblem,
  versionBadge,
} from './gallery-view'

const ID = '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'
const item = (over: Partial<GalleryItem> = {}): GalleryItem => ({
  id: ID,
  title: 'Teaser',
  kind: 'video',
  destination: 'youtube-short',
  createdAt: '2026-01-01T00:00:00.000Z',
  currentVersionId: 'v2',
  stage: 'final',
  versionCount: 2,
  dependents: [],
  ...over,
})
const version = (number: number, stage: Version['stage'] = 'final'): Version => ({
  id: `v${number}`,
  number,
  stage,
  createdAt: '2026-01-01T00:00:00.000Z',
  draftFile: `versions/v${number}/draft.mp4`,
})

describe('filters', () => {
  const items = [item(), item({ kind: 'image', destination: 'instagram-post' })]
  it('lists only the kinds that have items, in a stable order', () => {
    expect(kindsWithItems(items)).toEqual(['video', 'image'])
    expect(kindsWithItems([item()])).toEqual(['video'])
    expect(kindsWithItems([])).toEqual([])
  })
  it('filters by kind, or shows all', () => {
    expect(filterByKind(items, 'all')).toHaveLength(2)
    expect(filterByKind(items, 'image').map((i) => i.kind)).toEqual(['image'])
  })
})

describe('card text', () => {
  it('shows the version badge or "No video yet"', () => {
    expect(versionBadge(item())).toBe('v2')
    expect(versionBadge(item({ currentVersionId: null, stage: null, versionCount: 0 }))).toBe(
      'No video yet',
    )
  })
  it('hides the destination line when it only repeats the title', () => {
    expect(cardSubtitle(item({ title: 'YouTube Short' }))).toBeUndefined()
    expect(cardSubtitle(item({ title: 'Teaser' }))).toBe('YouTube Short')
  })
  it('tags drafts only', () => {
    expect(statusTag(item({ stage: 'draft' }))).toBe('Draft')
    expect(statusTag(item({ stage: 'final' }))).toBeUndefined()
    expect(statusTag(item({ stage: null }))).toBeUndefined()
  })
  it('builds the thumbnail url, or none', () => {
    expect(thumbnailUrl(item({ thumbnail: 'versions/v2/thumb.jpg' }))).toBe(
      `app-media://${ID}/versions/v2/thumb.jpg`,
    )
    expect(thumbnailUrl(item())).toBeUndefined()
  })
})

describe('deletePrompt', () => {
  it('names the item and says it can be undone', () => {
    const p = deletePrompt(item())
    expect(p.title).toBe('Delete "Teaser"?')
    expect(p.body).toMatch(/undo/i)
    expect(p.dependents).toEqual([])
  })
  it('lists what depends on it', () => {
    const p = deletePrompt(item({ dependents: ['Brand kit Acme', 'Collection Spring'] }))
    expect(p.dependents).toEqual(['Brand kit Acme', 'Collection Spring'])
    expect(p.body).toMatch(/depend/i)
  })
})

describe('previewBanner', () => {
  const versions = [version(2), version(1)]
  it('shows nothing for the current version', () => {
    expect(previewBanner(versions, 'v2')).toBeUndefined()
  })
  it('says which older version is previewed and whether roll back is possible', () => {
    expect(previewBanner(versions, 'v1')).toEqual({ text: 'Previewing v1', canRollBack: true })
  })
})

describe('titleProblem', () => {
  it('accepts 1 to 80 characters after trimming', () => {
    expect(titleProblem('  Hi ')).toBeUndefined()
    expect(titleProblem('x'.repeat(80))).toBeUndefined()
  })
  it('explains an empty or long title', () => {
    expect(titleProblem('   ')).toMatch(/name/i)
    expect(titleProblem('x'.repeat(81))).toMatch(/80/)
  })
})

describe('search and sort', () => {
  const a = item({ id: 'a', title: 'Zebra launch', createdAt: '2026-01-02T00:00:00.000Z' })
  const b = item({
    id: 'b',
    title: 'apple teaser',
    createdAt: '2026-01-03T00:00:00.000Z',
    collectionName: 'Spring',
  })
  const c = item({ id: 'c', title: 'Mango', createdAt: '2026-01-01T00:00:00.000Z' })
  const all = [a, b, c]

  it('keeps everything for an empty or blank query', () => {
    expect(searchItems(all, '')).toEqual(all)
    expect(searchItems(all, '   ')).toEqual(all)
  })
  it('matches the title, the collection and the destination, ignoring case', () => {
    expect(searchItems(all, 'ZEBRA').map((i) => i.id)).toEqual(['a'])
    expect(searchItems(all, 'spring').map((i) => i.id)).toEqual(['b'])
    expect(searchItems(all, 'short').length).toBe(3)
    expect(searchItems(all, 'nothing like this')).toEqual([])
  })
  it('sorts newest first, oldest first, A-Z and Z-A without changing the input', () => {
    expect(sortItems(all, 'newest').map((i) => i.id)).toEqual(['b', 'a', 'c'])
    expect(sortItems(all, 'oldest').map((i) => i.id)).toEqual(['c', 'a', 'b'])
    expect(sortItems(all, 'az').map((i) => i.id)).toEqual(['b', 'c', 'a'])
    expect(sortItems(all, 'za').map((i) => i.id)).toEqual(['a', 'c', 'b'])
    expect(all.map((i) => i.id)).toEqual(['a', 'b', 'c'])
  })
})
