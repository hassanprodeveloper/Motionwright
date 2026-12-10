import { describe, expect, it } from 'vitest'
import type { GalleryItem } from '@shared/assets/gallery'
import {
  cardSubtitle,
  deletePrompt,
  isFiltered,
  kindChips,
  rollbackPrompt,
  titleProblem,
} from './gallery-view'

const item = (over: Partial<GalleryItem> = {}): GalleryItem => ({
  sessionId: '11111111-1111-4111-8111-111111111111',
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
})

describe('AC-43 gallery view-model', () => {
  it('chips: All plus kinds that have items, in fixed order with counts', () => {
    const chips = kindChips([
      item({ kind: 'logo' }),
      item({ kind: 'video' }),
      item({ kind: 'video' }),
    ])
    expect(chips).toEqual([
      { kind: 'all', label: 'All', count: 3 },
      { kind: 'video', label: 'Video', count: 2 },
      { kind: 'logo', label: 'Logo', count: 1 },
    ])
  })

  it('subtitle: session title, plus the version count when there are several', () => {
    expect(cardSubtitle(item())).toBe('Channel refresh')
    expect(cardSubtitle(item({ versionCount: 3 }))).toBe('Channel refresh · 3 versions')
  })

  it('title must be 1 to 80 characters', () => {
    expect(titleProblem('  ')).toMatch(/empty/i)
    expect(titleProblem('x'.repeat(81))).toMatch(/80/)
    expect(titleProblem('Fine')).toBeUndefined()
  })

  it('delete prompt says trash and names collections', () => {
    const p = deletePrompt(item(), ['Shorts'])
    expect(p.title).toBe('Delete "Launch thumbnail"?')
    expect(p.body).toMatch(/trash/i)
    expect(p.body).toContain('Shorts')
  })

  it('rollback prompt lists the versions that go to the trash', () => {
    expect(rollbackPrompt(['v1', 'v2', 'v3'], 'v1')).toBe(
      'Make v1 current? v2 and v3 move to the trash.',
    )
  })

  it('isFiltered is false for an empty filter', () => {
    expect(isFiltered({})).toBe(false)
    expect(isFiltered({ search: ' ' })).toBe(false)
    expect(isFiltered({ kind: 'pdf' })).toBe(true)
  })
})
