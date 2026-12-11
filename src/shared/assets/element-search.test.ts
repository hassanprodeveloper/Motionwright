import { describe, expect, it } from 'vitest'
import type { Element } from '../elements'
import { MENTION_RESULTS } from './library'
import { searchElements } from './element-search'

let n = 0
const el = (name: string, over: Partial<Element> = {}): Element => ({
  id: `e${String(++n)}`,
  kind: 'image',
  name,
  file: `library/image/e${String(n)}/f.png`,
  source: 'upload',
  tags: [],
  createdAt: `2026-12-${String(10 + n).padStart(2, '0')}T00:00:00.000Z`,
  ...over,
})

describe('AC-20 @-mention search ranks names for the picker', () => {
  const logo = el('Logo')
  const logoDark = el('Logo dark', { kind: 'logo' })
  const brandLogo = el('Brand logo', { kind: 'logo' })
  const catalog = el('Mylogo pack')
  const tagged = el('Hero', { tags: ['logo'] })
  const all = [catalog, tagged, brandLogo, logoDark, logo]

  it('exact, then prefix, then word prefix, then substring, then tag; case-insensitive', () => {
    expect(searchElements(all, 'LOGO').map((e) => e.name)).toEqual([
      'Logo',
      'Logo dark',
      'Brand logo',
      'Mylogo pack',
      'Hero',
    ])
  })

  it('filters by kind', () => {
    expect(searchElements(all, 'logo', { kinds: ['logo'] }).map((e) => e.name)).toEqual([
      'Logo dark',
      'Brand logo',
    ])
  })

  it('an empty query gives the newest first, at most MENTION_RESULTS', () => {
    const many = Array.from({ length: 12 }, (_, i) => el(`N${String(i)}`))
    const r = searchElements(many, '')
    expect(r).toHaveLength(MENTION_RESULTS)
    expect(r[0]?.name).toBe('N11')
  })

  it('respects limit and returns nothing for no match', () => {
    expect(searchElements(all, 'logo', { limit: 2 })).toHaveLength(2)
    expect(searchElements(all, 'zzz')).toEqual([])
  })
})
