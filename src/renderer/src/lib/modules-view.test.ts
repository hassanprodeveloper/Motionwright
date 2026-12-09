import { describe, expect, it } from 'vitest'
import type { ModuleView } from '@shared/modules'
import {
  formatBytes,
  moduleAction,
  moduleBadge,
  moduleDot,
  moduleMeta,
  progressPercent,
} from './modules-view'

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

describe('moduleDot', () => {
  it('maps each state to a status dot', () => {
    expect(moduleDot('ready')).toEqual({ variant: 'success', isPulsing: false })
    expect(moduleDot('missing')).toEqual({ variant: 'warning', isPulsing: false })
    expect(moduleDot('broken')).toEqual({ variant: 'error', isPulsing: false })
    expect(moduleDot('downloading')).toEqual({ variant: 'accent', isPulsing: true })
    expect(moduleDot('installing')).toEqual({ variant: 'accent', isPulsing: true })
    expect(moduleDot('unavailable')).toEqual({ variant: 'neutral', isPulsing: false })
  })
})

describe('moduleMeta', () => {
  const m = {
    purpose: 'Reads text aloud',
    sizeBytes: 105_065_585,
    version: '1.2.0',
    license: 'MIT',
  } as ModuleView
  it('lists real facts only', () => {
    expect(moduleMeta(m)).toEqual([
      { label: 'Purpose', value: 'Reads text aloud' },
      { label: 'Size', value: '100 MB' },
      { label: 'Version', value: '1.2.0' },
      { label: 'Licence', value: 'MIT' },
    ])
  })
  it('says bundled modules come with the app', () => {
    expect(moduleMeta({ ...m, sizeBytes: 0 })[1]).toEqual({
      label: 'Size',
      value: 'Included with the app',
    })
  })
})
