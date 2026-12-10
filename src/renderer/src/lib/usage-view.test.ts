import { describe, expect, it } from 'vitest'
import type { ClaudeStatus, ClaudeUsage } from '@shared/claude'
import { formatReset, formatResetShort, statusBarView } from './usage-view'

const NOW = 1_800_000_000_000
const sec = (offsetSeconds: number): number => NOW / 1000 + offsetSeconds
const ready: ClaudeStatus = {
  state: 'ready',
  version: '2.1.337',
  path: '/x',
  plan: 'Max 5x',
  checkedAt: 'now',
}

describe('formatReset', () => {
  it('formats minutes, hours and days', () => {
    expect(formatReset(sec(30), NOW)).toBe('under 1 min')
    expect(formatReset(sec(45 * 60), NOW)).toBe('45 min')
    expect(formatReset(sec(2 * 3600 + 14 * 60), NOW)).toBe('2 h 14 min')
    expect(formatReset(sec(3 * 86400 + 4 * 3600), NOW)).toBe('3 d 4 h')
  })
  it('says now when the time has passed', () => {
    expect(formatReset(sec(-5), NOW)).toBe('now')
  })
})

describe('formatResetShort', () => {
  it('writes hours and minutes the way the bar shows them', () => {
    expect(formatResetShort(sec(45 * 60), NOW)).toBe('45m')
    expect(formatResetShort(sec(2 * 3600 + 52 * 60), NOW)).toBe('2h 52m')
    expect(formatResetShort(sec(4 * 86400 + 4 * 3600), NOW)).toBe('4d 4h')
    expect(formatResetShort(sec(-5), NOW)).toBe('now')
  })
})

describe('statusBarView', () => {
  it('shows checking before the first status', () => {
    const v = statusBarView(null, null, NOW)
    expect(v.label).toBe('Checking Claude…')
    expect(v.plan).toBeNull()
  })
  it('shows the plan and an honest message when no limits were seen', () => {
    const v = statusBarView(ready, null, NOW)
    expect(v.label).toBe('Claude ready')
    expect(v.plan).toBe('Max 5x')
    expect(v.limits).toEqual([])
    expect(v.limitsNote).toBe('Limits not available until your first chat message')
  })
  it('shows each window as a percent with its reset time', () => {
    const usage: ClaudeUsage = {
      seenAt: 'x',
      windows: [
        { id: 'five_hour', utilization: 0.014, resetsAt: sec(3600) },
        { id: 'seven_day', utilization: 0.19, resetsAt: sec(86400 * 2) },
      ],
    }
    const v = statusBarView(ready, usage, NOW)
    expect(v.limitsNote).toBeNull()
    expect(v.limits).toEqual([
      { label: '5-hour', percent: 1, resets: '1 h 0 min', short: '1h 0m', level: 'ok' },
      { label: '7-day', percent: 19, resets: '2 d 0 h', short: '2d 0h', level: 'ok' },
    ])
  })
  it('warns when a window is nearly used', () => {
    const usage: ClaudeUsage = {
      seenAt: 'x',
      windows: [{ id: 'five_hour', utilization: 0.92, resetsAt: sec(60) }],
    }
    expect(statusBarView(ready, usage, NOW).limits[0]?.level).toBe('high')
  })
  it('hides limits and plan when Claude is not ready', () => {
    const v = statusBarView({ state: 'not-installed', checkedAt: 'n' }, null, NOW)
    expect(v.label).toBe('Claude not installed')
    expect(v.limitsNote).toBeNull()
    expect(v.plan).toBeNull()
  })
})
