import { describe, expect, it } from 'vitest'
import type { GalleryItem } from '@shared/gallery'
import { DESTINATIONS } from '@shared/generation'
import { detailFacts, formatDuration, generationBytes } from './detail-facts'

const item: GalleryItem = {
  id: '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10',
  title: 'Teaser',
  kind: 'video',
  destination: 'youtube-short',
  createdAt: '2026-01-01T00:00:00.000Z',
  currentVersionId: 'v2',
  stage: 'final',
  versionCount: 2,
  dependents: [],
  collectionName: 'Launch',
}

describe('formatDuration', () => {
  it('shows minutes and seconds', () => {
    expect(formatDuration(0)).toBe('0:00')
    expect(formatDuration(9.6)).toBe('0:10')
    expect(formatDuration(75)).toBe('1:15')
  })
})

describe('generationBytes', () => {
  it('adds outputs and history of the matching generation', () => {
    const usage = { generations: [{ id: item.id, title: 'x', outputs: 1000, history: 500 }] }
    expect(generationBytes(usage, item.id)).toBe(1500)
    expect(generationBytes(usage, 'other')).toBeUndefined()
    expect(generationBytes(null, item.id)).toBeUndefined()
  })
})

describe('detailFacts', () => {
  it('lists what is known, in a fixed order, and skips what is not', () => {
    const rows = detailFacts(item, { updated: '2026-01-02T00:00:00.000Z' })
    expect(rows.map((r) => r.label)).toEqual(['Kind', 'Destination', 'Collection', 'Updated'])
    expect(rows[1]?.value).toBe(DESTINATIONS.find((d) => d.id === 'youtube-short')?.label)
  })
  it('adds brand kit, size and duration when known', () => {
    const rows = detailFacts(item, {
      kit: 'Ember',
      bytes: 2_500_000,
      seconds: 12,
      updated: '2026-01-02T00:00:00.000Z',
    })
    expect(rows.map((r) => r.label)).toEqual([
      'Kind',
      'Destination',
      'Brand kit',
      'Collection',
      'Size',
      'Duration',
      'Updated',
    ])
    expect(rows.find((r) => r.label === 'Duration')?.value).toBe('0:12')
  })
})
