import { describe, expect, it } from 'vitest'
import { needsAttention, nextStatus, unreadAfter } from './status'

describe('AC-9 status transitions', () => {
  it('AC-9 maps turn triggers to statuses', () => {
    expect(nextStatus('idle', { type: 'turn-started' })).toBe('working')
    expect(
      nextStatus('working', { type: 'turn-ended', needsUser: false, waitingOnJobs: false }),
    ).toBe('done')
    expect(
      nextStatus('working', { type: 'turn-ended', needsUser: true, waitingOnJobs: false }),
    ).toBe('needs-you')
    expect(
      nextStatus('working', { type: 'turn-ended', needsUser: false, waitingOnJobs: true }),
    ).toBe('working')
    expect(nextStatus('working', { type: 'turn-failed' })).toBe('failed')
    expect(nextStatus('working', { type: 'turn-stopped' })).toBe('idle')
    expect(nextStatus('done', { type: 'job-ended-unwatched' })).toBe('needs-you')
  })
  it('AC-9 boot resets only working to idle', () => {
    expect(nextStatus('working', { type: 'boot' })).toBe('idle')
    expect(nextStatus('done', { type: 'boot' })).toBe('done')
    expect(nextStatus('needs-you', { type: 'boot' })).toBe('needs-you')
  })
})

describe('AC-8 unread rule', () => {
  it('AC-8 done, failed and needs-you need attention; working and idle do not', () => {
    expect(['done', 'failed', 'needs-you'].every((s) => needsAttention(s as 'done'))).toBe(true)
    expect(needsAttention('working') || needsAttention('idle')).toBe(false)
  })
  it('AC-8 sets unread only when the session is not the active tab', () => {
    expect(unreadAfter({ status: 'done', isActiveTab: false, wasUnread: false })).toBe(true)
    expect(unreadAfter({ status: 'done', isActiveTab: true, wasUnread: false })).toBe(false)
    expect(unreadAfter({ status: 'working', isActiveTab: false, wasUnread: false })).toBe(false)
  })
  it('AC-8 a status change never clears unread', () => {
    expect(unreadAfter({ status: 'working', isActiveTab: true, wasUnread: true })).toBe(true)
  })
})
