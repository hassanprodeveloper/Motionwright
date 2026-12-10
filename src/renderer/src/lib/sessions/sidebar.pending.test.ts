import { describe, expect, it } from 'vitest'
import type { SessionSummary } from '@shared/sessions'
import { recentSessions, shouldMarkRead, sidebarRows } from './sidebar'
import { statusView } from './status-view'

const at = '2026-12-11T10:00:00.000Z'
const s = (title: string, over: Partial<SessionSummary> = {}): SessionSummary => ({
  id: crypto.randomUUID(),
  title,
  status: 'idle',
  unread: false,
  updatedAt: at,
  ...over,
})

describe('AC-32 status view and sidebar rows', () => {
  it('AC-32 maps every status to a label and dot', () => {
    expect(statusView('working')).toEqual({ label: 'Working', variant: 'accent', isPulsing: true })
    expect(statusView('needs-you')).toEqual({
      label: 'Needs you',
      variant: 'warning',
      isPulsing: false,
    })
    expect(statusView('done')).toEqual({ label: 'Done', variant: 'success', isPulsing: false })
    expect(statusView('failed')).toEqual({ label: 'Failed', variant: 'error', isPulsing: false })
    expect(statusView('idle')).toEqual({ label: 'Idle', variant: 'neutral', isPulsing: false })
  })
  it('AC-32 sorts by last activity and marks unread, open and active', () => {
    const a = s('A', { status: 'done', unread: true, updatedAt: '2026-12-11T12:00:00.000Z' })
    const b = s('B', { updatedAt: '2026-12-11T11:00:00.000Z' })
    const c = s('C')
    const rows = sidebarRows([c, b, a], { open: [c.id, a.id], active: a.id })
    expect(rows.map((r) => r.title)).toEqual(['A', 'B', 'C'])
    expect(rows[0]).toMatchObject({
      unread: true,
      isOpen: true,
      isActive: true,
      status: statusView('done'),
    })
    expect(rows[1]).toMatchObject({ isOpen: false, isActive: false })
    expect(rows[2]).toMatchObject({ isOpen: true, isActive: false })
  })
})

describe('AC-32 failed off-tab', () => {
  it('AC-32 a failed, unread session that is not the active tab shows Failed and unread', () => {
    const f = s('F', { status: 'failed', unread: true, updatedAt: '2026-12-11T12:00:00.000Z' })
    const other = s('O')
    const [row] = sidebarRows([f, other], { open: [f.id, other.id], active: other.id })
    expect(row).toMatchObject({ unread: true, isActive: false, status: statusView('failed') })
  })
})

describe('AC-41 recent sessions', () => {
  it('AC-41 takes the first five by default', () => {
    const all = Array.from({ length: 7 }, (_, i) => s(`S${i}`))
    expect(recentSessions(all).map((x) => x.title)).toEqual(['S0', 'S1', 'S2', 'S3', 'S4'])
    expect(recentSessions([])).toEqual([])
  })
})

describe('AC-43 mark read', () => {
  it('AC-43 only for the unread active tab while the window has focus', () => {
    const u = s('U', { unread: true, status: 'done' })
    expect(shouldMarkRead({ activeId: u.id, isFocused: true, session: u })).toBe(true)
    expect(shouldMarkRead({ activeId: u.id, isFocused: false, session: u })).toBe(false)
    expect(shouldMarkRead({ activeId: null, isFocused: true, session: u })).toBe(false)
    expect(
      shouldMarkRead({ activeId: u.id, isFocused: true, session: { ...u, unread: false } }),
    ).toBe(false)
  })
})
