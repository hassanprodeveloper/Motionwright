import { describe, expect, it } from 'vitest'
import type { StorageUsage } from '@shared/storage'
import {
  categoryRows,
  diskLevel,
  exportLabel,
  expiryLabel,
  formatSize,
  freesLabel,
  moduleStorageLabel,
} from './storage-view'

const GB = 1024 ** 3
const usage = (over: Partial<StorageUsage['categories']> = {}): StorageUsage => ({
  categories: {
    outputs: 0,
    history: 0,
    working: 0,
    libraries: 0,
    trash: 0,
    modules: 0,
    other: 0,
    ...over,
  },
  modules: [],
  generations: [],
  freeBytes: 100 * GB,
  unreadable: 0,
})

describe('formatSize', () => {
  it('uses the largest sensible unit', () => {
    expect(formatSize(0)).toBe('0 B')
    expect(formatSize(1500)).toBe('1.5 KB')
    expect(formatSize(5 * 1024 ** 2)).toBe('5.0 MB')
    expect(formatSize(1.4 * GB)).toBe('1.4 GB')
  })
})

describe('categoryRows', () => {
  it('lists every category with its share of the used space', () => {
    const rows = categoryRows(usage({ outputs: 300, history: 100 }))
    expect(rows).toHaveLength(7)
    expect(rows[0]).toMatchObject({ category: 'outputs', label: 'Current videos', percent: 75 })
    expect(rows[1]).toMatchObject({ category: 'history', percent: 25 })
    expect(rows.reduce((n, r) => n + r.percent, 0)).toBe(100)
  })

  it('is all zero when nothing is used', () => {
    expect(categoryRows(usage()).every((r) => r.percent === 0)).toBe(true)
  })
})

describe('diskLevel', () => {
  it('warns under 5 GB and errors under 1 GB', () => {
    expect(diskLevel(10 * GB)).toBe('ok')
    expect(diskLevel(5 * GB)).toBe('ok')
    expect(diskLevel(5 * GB - 1)).toBe('warning')
    expect(diskLevel(GB)).toBe('warning')
    expect(diskLevel(GB - 1)).toBe('error')
  })
})

describe('freesLabel', () => {
  it('names the amount and how many generations it comes from', () => {
    expect(
      freesLabel({
        bytes: 1.4 * GB,
        perGeneration: Array(12).fill({ id: 'x', title: 't', bytes: 1 }),
      }),
    ).toBe('Frees 1.4 GB from 12 generations')
    expect(freesLabel({ bytes: 2048, perGeneration: [{ id: 'x', title: 't', bytes: 2048 }] })).toBe(
      'Frees 2.0 KB from 1 generation',
    )
    expect(freesLabel({ bytes: 0, perGeneration: [] })).toBe('Nothing to clear')
  })
})

describe('expiryLabel', () => {
  const now = Date.parse('2026-12-10T00:00:00.000Z')
  it('says how long is left', () => {
    expect(expiryLabel('2026-12-13T00:00:00.000Z', now)).toBe('Empties in 3 days')
    expect(expiryLabel('2026-12-11T00:00:00.000Z', now)).toBe('Empties in 1 day')
    expect(expiryLabel('2026-12-10T05:00:00.000Z', now)).toBe('Empties today')
    expect(expiryLabel('2026-12-01T00:00:00.000Z', now)).toBe('Empties today')
  })
})

describe('moduleStorageLabel and exportLabel', () => {
  it('describes a module row', () => {
    expect(moduleStorageLabel('ready', 5 * 1024 ** 2)).toBe('5.0 MB on disk')
    expect(moduleStorageLabel('missing', 0)).toBe('Not installed')
  })

  it('describes export progress', () => {
    expect(exportLabel(null)).toBe('')
    expect(exportLabel({ stage: 'writing', doneFiles: 3, totalFiles: 12 })).toBe(
      'Saved 3 of 12 files',
    )
    expect(exportLabel({ stage: 'done', doneFiles: 12, totalFiles: 12 })).toBe('Export saved')
    expect(exportLabel({ stage: 'cancelled', doneFiles: 1, totalFiles: 12 })).toBe(
      'Export cancelled',
    )
    expect(exportLabel({ stage: 'failed', doneFiles: 1, totalFiles: 12, error: 'disk full' })).toBe(
      'Export failed: disk full',
    )
  })
})
