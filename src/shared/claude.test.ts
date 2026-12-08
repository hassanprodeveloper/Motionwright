import { describe, expect, it } from 'vitest'
import { ClaudeStatus } from './claude'

const base = { checkedAt: '2026-12-08T10:00:00.000Z' }

describe('ClaudeStatus', () => {
  it('accepts each state', () => {
    const states = [
      { state: 'ready', version: '2.1.337', path: '/bin/claude' },
      { state: 'not-installed' },
      { state: 'outdated', version: '2.0.0', path: '/bin/claude', minimum: '2.1.330' },
      { state: 'broken', reason: 'exited with code 1', lastPath: '/bin/claude' },
      { state: 'not-signed-in', version: '2.1.337', path: '/bin/claude' },
    ]
    for (const s of states) expect(ClaudeStatus.safeParse({ ...s, ...base }).success).toBe(true)
  })

  it('rejects an unknown state and a ready state without a version', () => {
    expect(ClaudeStatus.safeParse({ state: 'weird', ...base }).success).toBe(false)
    expect(ClaudeStatus.safeParse({ state: 'ready', path: '/x', ...base }).success).toBe(false)
  })

  it('drops unknown fields such as an email', () => {
    const parsed = ClaudeStatus.parse({ state: 'not-installed', email: 'a@b.c', ...base })
    expect(parsed).not.toHaveProperty('email')
  })
})
