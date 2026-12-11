import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { StorageUsage } from '@shared/assets/storage'
import { StoragePage } from './StoragePage'

const noop = () => undefined
const usage: StorageUsage = {
  categories: {
    sessions: 5,
    outputs: 20,
    history: 10,
    attachments: 0,
    library: 0,
    trash: 0,
    modules: 0,
    other: 0,
  },
  modules: [],
  sessions: [{ id: 's2', title: 'Channel refresh', own: 5, outputs: [] }],
  freeBytes: 512 * 1024 ** 2,
  unreadable: 0,
}
const html = (u: StorageUsage | undefined) =>
  renderToStaticMarkup(
    <StoragePage
      usage={u}
      trash={[]}
      now={new Date('2026-12-11T10:00:00.000Z')}
      onRefresh={noop}
      onRestore={noop}
      onEmptyTrash={noop}
      onExport={noop}
      onCancelExport={noop}
      onOpenSession={noop}
    />,
  )

describe('AC-46 the storage page', () => {
  it('shows sessions in the tree, a low-disk error and the export action', () => {
    const out = html(usage)
    expect(out).toContain('Channel refresh')
    expect(out).toMatch(/low on space|almost full/i)
    expect(out).toContain('Export all data')
  })

  it('shows an empty trash state', () => {
    expect(html(usage)).toContain('Trash is empty')
  })
})
