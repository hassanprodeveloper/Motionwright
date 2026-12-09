import { describe, expect, it } from 'vitest'
import type { MediaEntry } from '@shared/media-library'
import { filterMedia, mediaTypesWithItems, searchMedia, sortMedia } from './library-browse'

const make = (name: string, mime: MediaEntry['mime'], createdAt: string): MediaEntry => ({
  id: crypto.randomUUID(),
  name,
  file: 'image.png',
  mime,
  bytes: 10,
  width: 1,
  height: 1,
  sha256: 'a'.repeat(64),
  createdAt,
})
const logo = make('Logo', 'image/png', '2026-01-01T00:00:00Z')
const photo = make('beach photo', 'image/jpeg', '2026-03-01T00:00:00Z')
const anim = make('Anim', 'image/gif', '2026-02-01T00:00:00Z')
const all = [logo, photo, anim]

describe('library browse', () => {
  it('searches name and type, ignoring case; blank keeps all', () => {
    expect(searchMedia(all, '  ')).toHaveLength(3)
    expect(searchMedia(all, 'BEACH')).toEqual([photo])
    expect(searchMedia(all, 'gif')).toEqual([anim])
  })
  it('sorts a copy', () => {
    const before = [...all]
    expect(sortMedia(all, 'newest')).toEqual([photo, anim, logo])
    expect(sortMedia(all, 'oldest')).toEqual([logo, anim, photo])
    expect(sortMedia(all, 'az').map((e) => e.name)).toEqual(['Anim', 'beach photo', 'Logo'])
    expect(sortMedia(all, 'za').map((e) => e.name)).toEqual(['Logo', 'beach photo', 'Anim'])
    expect(all).toEqual(before)
  })
  it('lists only the types that exist, in a fixed order', () => {
    expect(mediaTypesWithItems(all)).toEqual(['png', 'jpeg', 'gif'])
    expect(mediaTypesWithItems([])).toEqual([])
  })
  it('filters by type', () => {
    expect(filterMedia(all, 'all')).toHaveLength(3)
    expect(filterMedia(all, 'jpeg')).toEqual([photo])
  })
})
