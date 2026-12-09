import { describe, expect, it } from 'vitest'
import {
  ClearHistoryInput,
  ClearPreview,
  ExportProgress,
  StorageCategory,
  StorageUsage,
  TrashItem,
} from './storage'

const zero = Object.fromEntries(StorageCategory.options.map((c) => [c, 0]))
const id = '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'

describe('storage schemas', () => {
  it('lists the seven categories', () => {
    expect(StorageCategory.options).toEqual([
      'outputs',
      'history',
      'working',
      'libraries',
      'trash',
      'modules',
      'other',
    ])
  })

  it('accepts a usage report', () => {
    const usage = {
      categories: zero,
      modules: [{ id: 'ffmpeg', bytes: 5 }],
      generations: [
        { id, title: 'Teaser', outputs: 10, history: 4, versions: [{ id: 'v1', bytes: 14 }] },
      ],
      freeBytes: 1000,
      unreadable: 0,
    }
    expect(StorageUsage.parse(usage)).toEqual(usage)
  })

  it('rejects a usage report with a missing category', () => {
    const rest = { ...zero, other: undefined }
    const report = { categories: rest, modules: [], generations: [], freeBytes: 0, unreadable: 0 }
    expect(StorageUsage.safeParse(report).success).toBe(false)
  })

  it('takes ids or all for clear history', () => {
    expect(ClearHistoryInput.safeParse({ ids: 'all', dryRun: true }).success).toBe(true)
    expect(ClearHistoryInput.safeParse({ ids: [id], dryRun: false }).success).toBe(true)
    expect(ClearHistoryInput.safeParse({ ids: ['x'], dryRun: false }).success).toBe(false)
    expect(ClearHistoryInput.safeParse({ ids: 'all' }).success).toBe(false)
  })

  it('describes a preview, a trash item and export progress', () => {
    const preview = { bytes: 3, perGeneration: [{ id, title: 'T', bytes: 3 }] }
    expect(ClearPreview.safeParse(preview).success).toBe(true)
    const item = {
      id: 'g:abc',
      kind: 'version-set',
      name: 'Teaser v2, v3',
      deletedAt: '2026-01-01T00:00:00.000Z',
      expiresAt: '2026-01-15T00:00:00.000Z',
      bytes: 9,
      restorable: false,
      reason: 'A newer version took the number.',
    }
    expect(TrashItem.parse(item)).toEqual(item)
    const progress = { stage: 'writing', doneFiles: 1, totalFiles: 4 }
    expect(ExportProgress.safeParse(progress).success).toBe(true)
  })
})
