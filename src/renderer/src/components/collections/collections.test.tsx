import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MAX_COLLECTIONS } from '@shared/assets/collections'
import type { CollectionSummary } from '@shared/assets/collections'
import { CollectionsPage } from './CollectionsPage'
import { atLimit, deleteCollectionPrompt, itemCountLabel, nameProblem } from './collections-view'

const c = (name: string, itemCount = 0, i = 1): CollectionSummary => ({
  id: `cccccccc-cccc-4ccc-8ccc-${String(i).padStart(12, '0')}`,
  name,
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
  itemCount,
  coverUrls: [],
})

describe('AC-44 collections view-model', () => {
  it('names: not empty, at most 60, unique ignoring case (except itself)', () => {
    const list = [c('Shorts')]
    expect(nameProblem(' ', list)).toMatch(/empty/i)
    expect(nameProblem('x'.repeat(61), list)).toMatch(/60/)
    expect(nameProblem('shorts', list)).toMatch(/already/i)
    expect(nameProblem('Shorts', list, list[0]?.id)).toBeUndefined()
  })

  it('item count labels', () => {
    expect([0, 1, 12].map(itemCountLabel)).toEqual(['No items', '1 item', '12 items'])
  })

  it('delete offers keep or trash when there are items, a plain confirm otherwise', () => {
    expect(deleteCollectionPrompt(c('Ads', 3)).choices.map((x) => x.value)).toEqual([
      'keep',
      'trash',
    ])
    expect(deleteCollectionPrompt(c('Ads', 3)).choices[1]?.label).toMatch(/3 outputs to the trash/)
    expect(deleteCollectionPrompt(c('Ads', 0)).choices).toEqual([])
  })

  it('limit at 50', () => {
    expect(
      atLimit(Array.from({ length: MAX_COLLECTIONS }, (_, i) => c(`C${String(i)}`, 0, i))),
    ).toBe(true)
    expect(atLimit([c('A')])).toBe(false)
  })
})

describe('AC-44 the collections page', () => {
  const noop = () => undefined
  const html = (list: CollectionSummary[]) =>
    renderToStaticMarkup(
      <CollectionsPage
        collections={list}
        onOpen={noop}
        onCreate={noop}
        onRename={noop}
        onDelete={noop}
      />,
    )

  it('lists collections with counts, or an empty state', () => {
    expect(html([c('Shorts', 2)])).toContain('2 items')
    expect(html([])).toContain('No collections yet')
  })
})
