import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { GalleryItem } from '@shared/assets/gallery'
import { GalleryPage } from './GalleryPage'

const noop = () => undefined
const item: GalleryItem = {
  sessionId: '11111111-1111-4111-8111-111111111111',
  outputId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  kind: 'video',
  title: 'Launch video',
  sessionTitle: 'Channel refresh',
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
  current: 'v2',
  versionCount: 2,
  collectionIds: [],
}
const html = (items: GalleryItem[], search?: string) =>
  renderToStaticMarkup(
    <GalleryPage
      items={items}
      collections={[]}
      filter={search ? { search } : {}}
      onFilter={noop}
      onOpen={noop}
      onOpenSession={noop}
      onRename={noop}
      onExport={noop}
      onDelete={noop}
      onAddToCollection={noop}
    />,
  )

describe('AC-43 the gallery page', () => {
  it('shows a card with title, session and version', () => {
    const out = html([item])
    expect(out).toContain('Launch video')
    expect(out).toContain('Channel refresh')
    expect(out).toContain('v2')
  })

  it('empty states differ for no outputs and no match', () => {
    expect(html([])).toContain('No outputs yet')
    expect(html([], 'zzz')).toContain('No outputs match')
  })
})
