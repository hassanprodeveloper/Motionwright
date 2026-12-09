import { describe, expect, it } from 'vitest'
import type { ClaudeStatus } from '@shared/claude'
import type { StorageUsage } from '@shared/storage'
import {
  DEFAULT_SETTINGS_PANEL,
  SETTINGS_PANELS,
  claudeFacts,
  storageSummary,
  videosLabel,
} from './settings-view'

const ready: ClaudeStatus = {
  state: 'ready',
  version: '2.1.0',
  path: '/usr/local/bin/claude',
  plan: 'Max 5x',
  checkedAt: 'now',
}

describe('settings panels', () => {
  it('lists only panels backed by real data, once each, general first', () => {
    const ids = SETTINGS_PANELS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual(['general', 'claude', 'storage', 'tools', 'diagnostics', 'about'])
    expect(DEFAULT_SETTINGS_PANEL).toBe('general')
  })

  it('gives every panel a label and one line of help', () => {
    for (const p of SETTINGS_PANELS) expect(p.label && p.description).toBeTruthy()
  })
})

describe('claudeFacts', () => {
  it('shows version, plan and location when ready', () => {
    expect(claudeFacts(ready)).toEqual([
      { label: 'Version', value: '2.1.0' },
      { label: 'Plan', value: 'Max 5x' },
      { label: 'Location', value: '/usr/local/bin/claude' },
    ])
  })
  it('leaves out the plan when unknown and handles missing Claude', () => {
    expect(claudeFacts({ ...ready, plan: undefined }).map((f) => f.label)).toEqual([
      'Version',
      'Location',
    ])
    expect(claudeFacts({ state: 'not-installed', checkedAt: 'now' })).toEqual([])
    expect(claudeFacts(null)).toEqual([])
  })
})

describe('storageSummary', () => {
  it('sums the categories and reports free disk', () => {
    const usage = {
      categories: { outputs: 1024 ** 3, history: 0, working: 0, libraries: 0, trash: 0 },
      modules: [],
      generations: [{ id: 'a', title: 'A', outputs: 1, history: 1 }],
      freeBytes: 20 * 1024 ** 3,
      unreadable: 0,
    } as unknown as StorageUsage
    expect(storageSummary(usage)).toEqual({
      used: '1.0 GB',
      free: '20.0 GB',
      generations: 1,
    })
  })
})

describe('videosLabel', () => {
  it('counts the videos listed in Storage, not every generation', () => {
    expect(videosLabel(1)).toBe('1 video')
    expect(videosLabel(5)).toBe('5 videos')
  })
})
