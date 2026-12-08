import { describe, expect, it } from 'vitest'
import { formatBytes, moduleAction, moduleBadge, progressPercent } from './modules-view'

describe('formatBytes', () => {
  it('uses MB and GB with sensible rounding', () => {
    expect(formatBytes(0)).toBe('0 MB')
    expect(formatBytes(105_065_585)).toBe('100 MB')
    expect(formatBytes(3_221_225_472)).toBe('3.0 GB')
  })
})

describe('moduleAction', () => {
  it('offers the right action for each state', () => {
    expect(moduleAction('missing')).toEqual({ label: 'Install', kind: 'install' })
    expect(moduleAction('broken')).toEqual({ label: 'Repair', kind: 'repair' })
    expect(moduleAction('downloading')).toEqual({ label: 'Cancel', kind: 'cancel' })
    expect(moduleAction('ready')).toBeUndefined()
    expect(moduleAction('unavailable')).toBeUndefined()
    expect(moduleAction('installing')).toBeUndefined()
  })
})

describe('moduleBadge and progressPercent', () => {
  it('maps states to badge variants', () => {
    expect(moduleBadge('ready').variant).toBe('success')
    expect(moduleBadge('broken').variant).toBe('error')
    expect(moduleBadge('missing').label).toBe('Not installed')
  })
  it('computes percent and guards zero totals', () => {
    expect(progressPercent({ doneBytes: 50, totalBytes: 200 })).toBe(25)
    expect(progressPercent({ doneBytes: 1, totalBytes: 0 })).toBe(0)
    expect(progressPercent(undefined)).toBe(0)
  })
})
