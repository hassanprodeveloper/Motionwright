import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Memory } from '@shared/memory'
import { MemoryRow } from './MemoryRow'

const memory: Memory = {
  id: '6f1c1c3e-1a2b-4c3d-8e9f-0a1b2c3d4e5f',
  title: 'Calm pacing',
  kind: 'preference',
  body: 'Prefers calm pacing.\nSecond line stays out of the list.',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

describe('spec 055 AC-10 memory row', () => {
  it('shows the title, the first line of the text, Edit and Delete', () => {
    const noop = (): void => {}
    const html = renderToStaticMarkup(<MemoryRow memory={memory} onEdit={noop} onDelete={noop} />)
    expect(html).toContain('Calm pacing')
    expect(html).toContain('Prefers calm pacing.')
    expect(html).not.toContain('Second line')
    expect(html).toMatch(/>Edit</)
    expect(html).toMatch(/>Delete</)
  })
})
