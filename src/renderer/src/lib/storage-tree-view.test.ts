import { describe, expect, it } from 'vitest'
import { bulkSummary, compareRows, treeRows } from './storage-tree-view'

const gens = [
  {
    id: 'g1',
    title: 'Teaser',
    outputs: 200,
    history: 100,
    versions: [
      { id: 'v1', bytes: 100 },
      { id: 'v10', bytes: 200 },
      { id: 'v2', bytes: 0 },
    ],
  },
  { id: 'g2', title: 'Alpha', outputs: 50, history: 0 },
]

describe('treeRows', () => {
  const rows = treeRows(gens)
  it('makes one row per generation with its total', () => {
    expect(rows.map((r) => [r.id, r.name, r.total])).toEqual([
      ['g1', 'Teaser', 300],
      ['g2', 'Alpha', 50],
    ])
  })
  it('puts versions under it, newest first, the highest number marked current', () => {
    const kids = rows[0]?.children ?? []
    expect(kids.map((k) => k.name)).toEqual(['v10', 'v2', 'v1'])
    expect(kids.map((k) => k.isCurrent)).toEqual([true, false, false])
    expect(kids[0]).toMatchObject({ current: 200, history: 0, total: 200 })
    expect(kids[2]).toMatchObject({ current: 0, history: 100, total: 100 })
  })
  it('has no children when the sizes of versions are unknown', () => {
    expect(rows[1]?.children).toBeUndefined()
  })
})

describe('compareRows', () => {
  const [a, b] = treeRows(gens)
  it('sorts by name, ignoring case, and by size', () => {
    expect(compareRows('name')(a!, b!)).toBeGreaterThan(0)
    expect(compareRows('total')(a!, b!)).toBeGreaterThan(0)
    expect(compareRows('history')(a!, b!)).toBeGreaterThan(0)
  })
})

describe('bulkSummary', () => {
  it('counts the selected videos and the space they use', () => {
    const rows = treeRows(gens)
    expect(bulkSummary(rows, new Set(['g1', 'g2']))).toEqual({ count: 2, bytes: 350 })
    expect(bulkSummary(rows, new Set(['g2']))).toEqual({ count: 1, bytes: 50 })
    expect(bulkSummary(rows, new Set())).toEqual({ count: 0, bytes: 0 })
  })
})
