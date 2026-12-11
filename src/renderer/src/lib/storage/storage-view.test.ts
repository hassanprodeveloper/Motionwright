import { describe, expect, it } from 'vitest'
import type { StorageUsage, TrashItem } from '@shared/assets/storage'
import {
  categoryBars,
  diskLevel,
  emptyTrashPrompt,
  formatBytes,
  trashRows,
  treeRows,
} from './storage-view'

const sessions: StorageUsage['sessions'] = [
  { id: 's1', title: 'Small', own: 1, outputs: [] },
  {
    id: 's2',
    title: 'Big',
    own: 5,
    outputs: [
      {
        id: 'o1',
        title: 'Thumb',
        current: 20,
        history: 10,
        versions: [
          { id: 'v1', bytes: 10, isCurrent: false },
          { id: 'v2', bytes: 20, isCurrent: true },
        ],
      },
    ],
  },
]

describe('AC-46 storage view-model', () => {
  it('tree: sessions biggest first, outputs under them, versions newest first', () => {
    const rows = treeRows(sessions)
    expect(rows.map((r) => [r.name, r.total])).toEqual([
      ['Big', 35],
      ['Small', 1],
    ])
    const output = rows[0]?.children?.[0]
    expect(output).toMatchObject({ level: 'output', current: 20, history: 10, total: 30 })
    expect(output?.children?.map((v) => [v.name, v.isCurrent])).toEqual([
      ['v2', true],
      ['v1', false],
    ])
  })

  it('bars: non-empty categories, biggest first, with shares', () => {
    const bars = categoryBars({
      categories: {
        sessions: 0,
        outputs: 75,
        history: 25,
        attachments: 0,
        library: 0,
        trash: 0,
        modules: 0,
        other: 0,
      },
    })
    expect(bars.map((b) => [b.label, b.share])).toEqual([
      ['Outputs', 0.75],
      ['Older versions', 0.25],
    ])
  })

  it('trash rows say when it was deleted and how long it stays', () => {
    const item: TrashItem = {
      id: 'trash-0001',
      kind: 'output',
      name: 'Thumb',
      deletedAt: '2026-12-09T10:00:00.000Z',
      expiresAt: '2026-12-23T10:00:00.000Z',
      bytes: 10,
      restorable: true,
    }
    expect(trashRows([item], new Date('2026-12-11T10:00:00.000Z'))).toEqual([
      {
        id: 'trash-0001',
        name: 'Thumb',
        kindLabel: 'Output',
        detail: 'Deleted 2 days ago · 12 days left',
        canRestore: true,
      },
    ])
  })

  it('disk level and byte formatting', () => {
    expect([10 * 1024 ** 3, 4 * 1024 ** 3, 512 * 1024 ** 2].map(diskLevel)).toEqual([
      'ok',
      'warn',
      'error',
    ])
    expect([0, 12 * 1024, 340 * 1024 ** 2, 1.2 * 1024 ** 3].map(formatBytes)).toEqual([
      '0 B',
      '12 KB',
      '340 MB',
      '1.2 GB',
    ])
  })
})

describe('emptyTrashPrompt', () => {
  it('names everything and the size when no item is given', () => {
    const p = emptyTrashPrompt(undefined, 2048)
    expect(p.title).toBe('Empty the trash?')
    expect(p.body).toContain('2.0 KB')
    expect(p.confirm).toBe('Empty trash')
  })
  it('names one item', () => {
    const p = emptyTrashPrompt('Intro video', 0)
    expect(p.title).toBe('Delete “Intro video” now?')
    expect(p.body).toContain('0 B')
    expect(p.confirm).toBe('Delete now')
  })
})
